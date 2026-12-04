import {
  type ExtractedMemoryFact,
  IsoDateTime,
  type MemoryFact,
  MemoryFactId,
  type MemoryScope,
  ProjectId,
  ThreadId,
} from "@deckcode/contracts";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- Fresh ids for facts and events have no other identity.
import * as NodeCrypto from "node:crypto";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as NodeSqliteClient from "@deckcode/shared/nodeSqliteClient";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as SqlSchema from "effect/sql/SqlSchema";

import { estimateTextTokens } from "@deckcode/provider-core/server/handoffBudget";

import { inspectFactText } from "./Blocklist.ts";
import { normalizeFactText } from "./FactExtractor.ts";

export class ChatMemoryStoreError extends Schema.TaggedError<ChatMemoryStoreError>()(
  "ChatMemoryStoreError",
  {
    operation: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Chat memory store operation '${this.operation}' failed.`;
  }
}

/** Personal facts not re-observed or recalled for this many idle days drop out of prompts. */
export const DEFAULT_DECAY_WINDOW_DAYS = 90;

/** Keeps the recall block a side note, not the conversation. */
export const CHAT_MEMORY_CONTEXT_TOKENS = 600;
const MAX_RECALLED_FACTS = 16;

/** The `memory_settings` singleton rows (spec §4.5) plus the configurable decay window. */
export const SETTINGS_KEY_ENABLED = "enabled";
export const SETTINGS_KEY_LAST_EXTRACTION_AT = "lastExtractionAt";
export const SETTINGS_KEY_DECAY_WATERMARK = "decayWatermark";
export const SETTINGS_KEY_DECAY_WINDOW_DAYS = "decayWindowDays";

export const ChatMemorySettings = Schema.Struct({
  enabled: Schema.Boolean,
  lastExtractionAt: Schema.NullOr(IsoDateTime),
  decayWatermark: Schema.NullOr(IsoDateTime),
  decayWindowDays: Schema.Int.check(Schema.isGreaterThan(0)),
});
export type ChatMemorySettings = typeof ChatMemorySettings.Type;

/**
 * The contract's `MemoryFact` plus staleness, which is derived at read time from the decay window
 * rather than written into a column: a decayed fact is kept in the database (user data is never
 * deleted silently) and excluded from prompts until the settings page removes it.
 */
export type MemoryFactRecord = MemoryFact & {
  readonly stale: boolean;
};

export interface SaveFactsResult {
  /** Newly inserted facts — the only ones that earn a first-save ("Remembered") event. */
  readonly saved: ReadonlyArray<MemoryFactRecord>;
  /** Duplicates of an existing fact: the existing row's last-seen time moved instead. */
  readonly refreshed: ReadonlyArray<MemoryFactRecord>;
  /** Blocklist refusals, each with why. Never stored, never echoed back to the model. */
  readonly refused: ReadonlyArray<{ readonly text: string; readonly reason: string }>;
}

export class ChatMemoryStore extends Context.Service<
  ChatMemoryStore,
  {
    readonly getSettings: () => Effect.Effect<ChatMemorySettings, ChatMemoryStoreError>;
    /** Flipping the master switch takes effect on the very next save and recall. */
    readonly setEnabled: (enabled: boolean) => Effect.Effect<void, ChatMemoryStoreError>;
    readonly setDecayWindowDays: (
      days: number,
    ) => Effect.Effect<void, ChatMemoryStoreError>;
    /** Records that an extraction pass ran (`lastExtractionAt`, `decayWatermark`). */
    readonly markExtraction: (
      now?: DateTime.Utc,
    ) => Effect.Effect<void, ChatMemoryStoreError>;
    /**
     * Persists candidate facts: blocklist first, then dedup by normalized text within scope and
     * owner (a duplicate bumps the existing row's last-seen time instead of inserting). Saves
     * nothing while the master switch is off.
     */
    readonly saveFacts: (input: {
      readonly projectId: ProjectId;
      readonly threadId: ThreadId | null;
      readonly sourceLabel: string;
      readonly facts: ReadonlyArray<ExtractedMemoryFact>;
      readonly now?: DateTime.Utc | undefined;
    }) => Effect.Effect<SaveFactsResult, ChatMemoryStoreError>;
    /**
     * Scoped recall for the next prompt build: personal facts everywhere plus the current
     * container's work facts, as one compact block ("" when there is nothing). Reads live rows —
     * a deletion or switch flip is honored by the very next call.
     */
    readonly recallBlock: (input: {
      readonly projectId: ProjectId;
      readonly now?: DateTime.Utc | undefined;
    }) => Effect.Effect<string, ChatMemoryStoreError>;
    /** The settings feed: facts with their staleness. Deleted rows only when asked. */
    readonly listFacts: (input?: {
      readonly scope?: MemoryScope | undefined;
      readonly ownerProjectId?: ProjectId | null | undefined;
      readonly includeDeleted?: boolean | undefined;
      readonly now?: DateTime.Utc | undefined;
    }) => Effect.Effect<ReadonlyArray<MemoryFactRecord>, ChatMemoryStoreError>;
    /** Per-item delete; honored by the next recall. */
    readonly deleteFact: (
      factId: MemoryFactId,
      now?: DateTime.Utc | undefined,
    ) => Effect.Effect<boolean, ChatMemoryStoreError>;
    /** "Forget everything": soft-deletes every fact. */
    readonly forgetEverything: (now?: DateTime.Utc | undefined) => Effect.Effect<number, ChatMemoryStoreError>;
  }
>()("deck/memory/ChatMemoryStore") {}

const MemoryFactDbRow = Schema.Struct({
  factId: MemoryFactId,
  scope: Schema.Literals(["personal", "work"]),
  ownerProjectId: Schema.NullOr(ProjectId),
  text: Schema.String,
  kind: Schema.Literals(["preference", "profile", "convention", "decision", "detail"]),
  sourceLabel: Schema.String,
  sourceThreadId: Schema.NullOr(ThreadId),
  importance: Schema.Int,
  learnedAt: IsoDateTime,
  lastUsedAt: Schema.NullOr(IsoDateTime),
  deletedAt: Schema.NullOr(IsoDateTime),
});

export const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const mapError =
    (operation: string) =>
    <A, E, R>(effect: Effect.Effect<A, E, R>) =>
      effect.pipe(Effect.mapError((cause) => new ChatMemoryStoreError({ operation, cause })));

  const readSetting = Schema.Struct({ key: Schema.String, value: Schema.String });
  const readSettings = SqlSchema.findAll({
    Request: Schema.Struct({}),
    Result: readSetting,
    execute: () => sql`SELECT key, value FROM memory_settings`,
  });

  const parseIso = (value: string | null): string | null =>
    // Rows only ever hold values this store wrote, which are ISO timestamps.
    value === null || value === "" ? null : Option.isSome(DateTime.make(value)) ? value : null;

  const getSettings: ChatMemoryStore["Service"]["getSettings"] = () =>
    readSettings({}).pipe(
      NodeSqliteClient.readOnly,
      Effect.map((rows) => {
        const byKey = new Map(rows.map((row) => [row.key, row.value]));
        const enabled = byKey.get(SETTINGS_KEY_ENABLED);
        const window = byKey.get(SETTINGS_KEY_DECAY_WINDOW_DAYS);
        return {
          // Master switch defaults ON: memory works until the user turns it off.
          enabled: enabled === undefined ? true : enabled === "true",
          lastExtractionAt: parseIso(byKey.get(SETTINGS_KEY_LAST_EXTRACTION_AT) ?? null),
          decayWatermark: parseIso(byKey.get(SETTINGS_KEY_DECAY_WATERMARK) ?? null),
          decayWindowDays:
            window === undefined
              ? DEFAULT_DECAY_WINDOW_DAYS
              : // A damaged row falls back to the default rather than disabling decay.
                Number.isFinite(Number(window)) && Number(window) > 0
                ? Math.trunc(Number(window))
                : DEFAULT_DECAY_WINDOW_DAYS,
        };
      }),
      mapError("getSettings"),
    );

  const writeSetting = (key: string, value: string) =>
    sql`
      INSERT INTO memory_settings (key, value)
      VALUES (${key}, ${value})
      ON CONFLICT (key) DO UPDATE SET value = excluded.value
    `.pipe(Effect.asVoid, mapError(`writeSetting:${key}`));

  const setEnabled: ChatMemoryStore["Service"]["setEnabled"] = (enabled) =>
    writeSetting(SETTINGS_KEY_ENABLED, enabled ? "true" : "false");

  const setDecayWindowDays: ChatMemoryStore["Service"]["setDecayWindowDays"] = (days) =>
    days > 0
      ? writeSetting(SETTINGS_KEY_DECAY_WINDOW_DAYS, String(Math.trunc(days)))
      : Effect.fail(
          new ChatMemoryStoreError({
            operation: "setDecayWindowDays",
            cause: new Error("The decay window must be a positive number of days."),
          }),
        );

  const markExtraction: ChatMemoryStore["Service"]["markExtraction"] = Effect.fn(
    "ChatMemoryStore.markExtraction",
  )(function* (now) {
    const at = DateTime.formatIso(now ?? (yield* DateTime.now));
    yield* writeSetting(SETTINGS_KEY_LAST_EXTRACTION_AT, at);
    yield* writeSetting(SETTINGS_KEY_DECAY_WATERMARK, at);
  }, mapError("markExtraction"));

  const selectFacts = SqlSchema.findAll({
    Request: Schema.Struct({
      scope: Schema.optional(Schema.Literals(["personal", "work"])),
      ownerProjectId: Schema.optional(Schema.NullOr(ProjectId)),
      factId: Schema.optional(MemoryFactId),
      includeDeleted: Schema.Boolean,
    }),
    Result: MemoryFactDbRow,
    execute: (request) => sql`
      SELECT
        fact_id AS "factId",
        scope,
        owner_project_id AS "ownerProjectId",
        text,
        kind,
        source_label AS "sourceLabel",
        source_thread_id AS "sourceThreadId",
        importance,
        learned_at AS "learnedAt",
        last_used_at AS "lastUsedAt",
        deleted_at AS "deletedAt"
      FROM memory_facts
      WHERE ${sql.and([
        ...(request.includeDeleted ? [] : [sql`deleted_at IS NULL`]),
        ...(request.scope === undefined ? [] : [sql`scope = ${request.scope}`]),
        ...(request.ownerProjectId === undefined
          ? []
          : request.ownerProjectId === null
            ? [sql`owner_project_id IS NULL`]
            : [sql`owner_project_id = ${request.ownerProjectId}`]),
        ...(request.factId === undefined ? [] : [sql`fact_id = ${request.factId}`]),
      ])}
      ORDER BY learned_at DESC, fact_id ASC
    `,
  });

  const isStale = (fact: MemoryFact, settings: ChatMemorySettings, now: DateTime.Utc): boolean => {
    const reference = fact.lastUsedAt ?? fact.learnedAt;
    // Rows only ever hold timestamps this store wrote, so the parse cannot fail.
    const idleMs = DateTime.toEpochMillis(now) - DateTime.toEpochMillis(DateTime.makeUnsafe(reference));
    // Only facts already old enough matter; a future timestamp is never stale.
    return idleMs > settings.decayWindowDays * 24 * 60 * 60 * 1000;
  };

  const withStaleness = (
    rows: ReadonlyArray<MemoryFact>,
    settings: ChatMemorySettings,
    now: DateTime.Utc,
  ): ReadonlyArray<MemoryFactRecord> =>
    rows.map((fact) => ({ ...fact, stale: isStale(fact, settings, now) }));

  const saveFacts: ChatMemoryStore["Service"]["saveFacts"] = Effect.fn("ChatMemoryStore.saveFacts")(
    function* (input) {
      const now = input.now ?? (yield* DateTime.now);
      const timestamp = DateTime.formatIso(now);
      const settings = yield* getSettings();
      // Master switch off: the save path writes nothing at all.
      if (!settings.enabled) {
        return { saved: [], refreshed: [], refused: [] };
      }
      const saved: Array<MemoryFactRecord> = [];
      const refreshed: Array<MemoryFactRecord> = [];
      const refused: Array<{ text: string; reason: string }> = [];
      for (const fact of input.facts) {
        // Hard blocklist before any write: credentials and file dumps never reach the database.
        const inspection = inspectFactText(fact.text);
        if (!inspection.allowed) {
          refused.push({ text: fact.text, reason: inspection.reason ?? "blocked" });
          continue;
        }
        const ownerProjectId = fact.scope === "work" ? input.projectId : null;
        const existing = yield* selectFacts({
          scope: fact.scope,
          ownerProjectId,
          includeDeleted: false,
        }).pipe(NodeSqliteClient.readOnly, mapError("saveFacts"));
        const textKey = normalizeFactText(fact.text);
        const duplicate = existing.find(
          (row) => normalizeFactText(row.text) === textKey,
        );
        if (duplicate !== undefined) {
          // Re-observed, not new: bump the existing row's last-seen time so decay restarts.
          yield* sql`
            UPDATE memory_facts
            SET last_used_at = ${timestamp},
                importance = MAX(importance, ${fact.importance})
            WHERE fact_id = ${duplicate.factId}
          `.pipe(mapError("saveFacts"));
          const updated: MemoryFactRecord = {
            ...duplicate,
            importance: Math.max(duplicate.importance, fact.importance),
            lastUsedAt: timestamp,
            stale: false,
          };
          refreshed.push(updated);
          continue;
        }
        const record: MemoryFact = {
          factId: MemoryFactId.make(`fact_${NodeCrypto.randomUUID()}`),
          scope: fact.scope,
          ownerProjectId,
          text: fact.text,
          kind: fact.kind,
          sourceLabel: input.sourceLabel,
          sourceThreadId: input.threadId,
          importance: fact.importance,
          learnedAt: timestamp,
          lastUsedAt: timestamp,
          deletedAt: null,
        };
        yield* sql`
          INSERT INTO memory_facts (
            fact_id, scope, owner_project_id, text, text_key, kind,
            source_label, source_thread_id, importance, learned_at, last_used_at, deleted_at
          )
          VALUES (
            ${record.factId}, ${record.scope}, ${record.ownerProjectId}, ${record.text},
            ${textKey}, ${record.kind}, ${record.sourceLabel}, ${record.sourceThreadId},
            ${record.importance}, ${record.learnedAt}, ${record.lastUsedAt}, NULL
          )
        `.pipe(mapError("saveFacts"));
        saved.push({ ...record, stale: false });
      }
      return { saved, refreshed, refused };
    },
    mapError("saveFacts"),
  );

  const recallBlock: ChatMemoryStore["Service"]["recallBlock"] = Effect.fn(
    "ChatMemoryStore.recallBlock",
  )(function* (input) {
    const now = input.now ?? (yield* DateTime.now);
    const settings = yield* getSettings();
    // Master switch off: the retrieve path returns nothing, live, on every call.
    if (!settings.enabled) return "";
    const rows = yield* selectFacts({ includeDeleted: false }).pipe(
      NodeSqliteClient.readOnly,
      mapError("recallBlock"),
    );
    // Personal facts apply everywhere; work facts never leave their owning project or notebook.
    const inScope = rows.filter(
      (row) => row.scope === "personal" || row.ownerProjectId === input.projectId,
    );
    const live = withStaleness(inScope, settings, now).filter((row) => !row.stale);
    if (live.length === 0) return "";
    const ranked = live
      .toSorted(
        (a, b) =>
          b.importance - a.importance ||
          (b.lastUsedAt ?? b.learnedAt).localeCompare(a.lastUsedAt ?? a.learnedAt),
      )
      .slice(0, MAX_RECALLED_FACTS);
    const header =
      "Memory about the user and this project (recalled from earlier conversations; may be out of date):";
    const lines: Array<string> = [];
    let used = estimateTextTokens(header);
    for (const fact of ranked) {
      const line =
        fact.scope === "personal" ? `- ${fact.text}` : `- ${fact.text} (learned in ${fact.sourceLabel})`;
      const cost = estimateTextTokens(line);
      if (used + cost > CHAT_MEMORY_CONTEXT_TOKENS) continue;
      used += cost;
      lines.push(line);
    }
    if (lines.length === 0) return "";
    // Touch what was recalled so decay measures attention, not age alone.
    yield* Effect.forEach(ranked, (fact) =>
      sql`UPDATE memory_facts SET last_used_at = ${DateTime.formatIso(now)} WHERE fact_id = ${fact.factId}`
        .pipe(mapError("recallBlock")),
    ).pipe(Effect.asVoid);
    return `${header}\n${lines.join("\n")}`;
  }, mapError("recallBlock"));

  const listFacts: ChatMemoryStore["Service"]["listFacts"] = Effect.fn("ChatMemoryStore.listFacts")(
    function* (input) {
      const now = input?.now ?? (yield* DateTime.now);
      const settings = yield* getSettings();
      const rows = yield* selectFacts({
        includeDeleted: input?.includeDeleted === true,
        ...(input?.scope === undefined ? {} : { scope: input.scope }),
        ...(input?.ownerProjectId === undefined ? {} : { ownerProjectId: input.ownerProjectId }),
      }).pipe(NodeSqliteClient.readOnly, mapError("listFacts"));
      return withStaleness(rows, settings, now);
    },
    mapError("listFacts"),
  );

  const deleteFact: ChatMemoryStore["Service"]["deleteFact"] = Effect.fn(
    "ChatMemoryStore.deleteFact",
  )(function* (factId, now) {
    const timestamp = DateTime.formatIso(now ?? (yield* DateTime.now));
    const rows = yield* selectFacts({ factId, includeDeleted: false }).pipe(
      NodeSqliteClient.readOnly,
      mapError("deleteFact"),
    );
    if (rows.length === 0) return false;
    yield* sql`
        UPDATE memory_facts SET deleted_at = ${timestamp} WHERE fact_id = ${factId}
      `.pipe(mapError("deleteFact"));
    return true;
  }, mapError("deleteFact"));

  const forgetEverything: ChatMemoryStore["Service"]["forgetEverything"] = Effect.fn(
    "ChatMemoryStore.forgetEverything",
  )(function* (now) {
    const timestamp = DateTime.formatIso(now ?? (yield* DateTime.now));
    const rows = yield* selectFacts({ includeDeleted: false }).pipe(
      NodeSqliteClient.readOnly,
      mapError("forgetEverything"),
    );
    if (rows.length === 0) return 0;
    yield* sql`UPDATE memory_facts SET deleted_at = ${timestamp} WHERE deleted_at IS NULL`.pipe(
      mapError("forgetEverything"),
    );
    return rows.length;
  }, mapError("forgetEverything"));

  return ChatMemoryStore.of({
    getSettings,
    setEnabled,
    setDecayWindowDays,
    markExtraction,
    saveFacts,
    recallBlock,
    listFacts,
    deleteFact,
    forgetEverything,
  });
});

export const layer = Layer.effect(ChatMemoryStore, make);
