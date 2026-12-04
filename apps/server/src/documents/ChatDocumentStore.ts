import {
  DocumentId,
  DocumentFormat,
  DocumentTemplateId,
  GeneratedDocument,
  ProjectId,
  ThreadId,
} from "@deckcode/contracts";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- A document row needs a fresh identity and build id.
import * as NodeCrypto from "node:crypto";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as NodeSqliteClient from "@deckcode/shared/nodeSqliteClient";
import * as SqlSchema from "effect/sql/SqlSchema";

/**
 * `chat_documents` rows: one live row per (notebook, requested file name). A rebuild of the same
 * logical file updates that row in place (new `buildId`); a new name inserts a row.
 */

export class ChatDocumentStoreError extends Schema.TaggedError<ChatDocumentStoreError>()(
  "ChatDocumentStoreError",
  {
    operation: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Chat document operation '${this.operation}' failed.`;
  }
}

const ChatDocumentDbRow = Schema.Struct({
  documentId: DocumentId,
  projectId: ProjectId,
  threadId: ThreadId,
  logicalName: Schema.String,
  fileName: Schema.String,
  format: DocumentFormat,
  template: Schema.NullOr(DocumentTemplateId),
  relativePath: Schema.String,
  absolutePath: Schema.String,
  sizeBytes: Schema.Int,
  buildId: Schema.String,
  createdAt: Schema.String,
  updatedAt: Schema.String,
  deletedAt: Schema.NullOr(Schema.String),
});

const decodeRow = Schema.decodeUnknownSync(ChatDocumentDbRow);

export interface RegisterDocumentInput {
  readonly projectId: ProjectId;
  readonly threadId: ThreadId;
  /** The requested (sanitized) name: the logical file identity of this notebook. */
  readonly logicalName: string;
  /** The on-disk name, which a collision may have renamed (`report (2).docx`). */
  readonly fileName: string;
  readonly format: DocumentFormat;
  readonly template: DocumentTemplateId | null;
  readonly relativePath: string;
  readonly absolutePath: string;
  readonly sizeBytes: number;
}

export interface RegisteredDocument {
  readonly document: GeneratedDocument;
  /** True when an existing live row was updated in place rather than inserted. */
  readonly rebuilt: boolean;
}

export class ChatDocumentStore extends Context.Service<
  ChatDocumentStore,
  {
    /** The live row for a requested logical name, if this notebook already built one. */
    readonly findLive: (
      projectId: ProjectId,
      logicalName: string,
    ) => Effect.Effect<Option.Option<GeneratedDocument>, ChatDocumentStoreError>;
    /**
     * Inserts the notebook's first build of a name, or updates the existing row in place with a
     * new `buildId` — never a second live row for the same name.
     */
    readonly register: (
      input: RegisterDocumentInput,
    ) => Effect.Effect<RegisteredDocument, ChatDocumentStoreError>;
    readonly get: (
      documentId: DocumentId,
    ) => Effect.Effect<Option.Option<GeneratedDocument>, ChatDocumentStoreError>;
    readonly listByThread: (
      threadId: ThreadId,
    ) => Effect.Effect<ReadonlyArray<GeneratedDocument>, ChatDocumentStoreError>;
    /** Notebooks are projects with `kind = 'chat'`; absent kind reads as `'code'`. */
    readonly projectKind: (
      projectId: ProjectId,
    ) => Effect.Effect<Option.Option<"chat" | "code">, ChatDocumentStoreError>;
  }
>()("deck/documents/ChatDocumentStore") {}

export const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const mapError =
    (operation: string) =>
    <A, E, R>(effect: Effect.Effect<A, E, R>) =>
      effect.pipe(Effect.mapError((cause) => new ChatDocumentStoreError({ operation, cause })));

  const selectLive = SqlSchema.findAll({
    Request: Schema.Struct({
      projectId: ProjectId,
      logicalName: Schema.String,
    }),
    Result: ChatDocumentDbRow,
    execute: (request) => sql`
      SELECT
        document_id AS "documentId",
        project_id AS "projectId",
        thread_id AS "threadId",
        logical_name AS "logicalName",
        file_name AS "fileName",
        format,
        template,
        relative_path AS "relativePath",
        absolute_path AS "absolutePath",
        size_bytes AS "sizeBytes",
        build_id AS "buildId",
        created_at AS "createdAt",
        updated_at AS "updatedAt",
        deleted_at AS "deletedAt"
      FROM chat_documents
      WHERE ${sql.and([
        sql`project_id = ${request.projectId}`,
        sql`logical_name = ${request.logicalName}`,
        sql`deleted_at IS NULL`,
      ])}
      LIMIT 1
    `,
  });

  const findLive: ChatDocumentStore["Service"]["findLive"] = (projectId, logicalName) =>
    selectLive({ projectId, logicalName }).pipe(
      NodeSqliteClient.readOnly,
      Effect.map((rows) =>
        rows[0] === undefined ? Option.none() : Option.some(decodeRow(rows[0])),
      ),
      mapError("findLive"),
    );

  const register: ChatDocumentStore["Service"]["register"] = Effect.fn(
    "ChatDocumentStore.register",
  )(function* (input) {
    const now = DateTime.formatIso(yield* DateTime.now);
    const existing = yield* findLive(input.projectId, input.logicalName);
    if (Option.isSome(existing)) {
      const row = existing.value;
      const buildId = `build_${NodeCrypto.randomUUID()}`;
      yield* sql`
          UPDATE chat_documents SET
            thread_id = ${input.threadId},
            format = ${input.format},
            template = ${input.template},
            relative_path = ${input.relativePath},
            absolute_path = ${input.absolutePath},
            size_bytes = ${input.sizeBytes},
            build_id = ${buildId},
            updated_at = ${now}
          WHERE document_id = ${row.documentId}
        `.pipe(Effect.asVoid, mapError("register.update"));
      return {
        document: { ...row, ...input, buildId, updatedAt: now },
        rebuilt: true,
      };
    }
    const documentId = DocumentId.make(`doc_${NodeCrypto.randomUUID()}`);
    const buildId = `build_${NodeCrypto.randomUUID()}`;
    yield* sql`
        INSERT INTO chat_documents (
          document_id, project_id, thread_id, logical_name, file_name, format, template,
          relative_path, absolute_path, size_bytes, build_id,
          created_at, updated_at, deleted_at
        )
        VALUES (
          ${documentId}, ${input.projectId}, ${input.threadId}, ${input.logicalName}, ${input.fileName},
          ${input.format}, ${input.template}, ${input.relativePath}, ${input.absolutePath},
          ${input.sizeBytes}, ${buildId}, ${now}, ${now}, NULL
        )
      `.pipe(Effect.asVoid, mapError("register.insert"));
    return {
      document: {
        documentId,
        projectId: input.projectId,
        threadId: input.threadId,
        logicalName: input.logicalName,
        fileName: input.fileName,
        format: input.format,
        template: input.template,
        relativePath: input.relativePath,
        absolutePath: input.absolutePath,
        sizeBytes: input.sizeBytes,
        buildId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      rebuilt: false,
    };
  }, mapError("register"));

  const get: ChatDocumentStore["Service"]["get"] = Effect.fn("ChatDocumentStore.get")(
    function* (documentId) {
      const rows = yield* sql`
      SELECT
        document_id AS "documentId",
        project_id AS "projectId",
        thread_id AS "threadId",
        logical_name AS "logicalName",
        file_name AS "fileName",
        format,
        template,
        relative_path AS "relativePath",
        absolute_path AS "absolutePath",
        size_bytes AS "sizeBytes",
        build_id AS "buildId",
        created_at AS "createdAt",
        updated_at AS "updatedAt",
        deleted_at AS "deletedAt"
      FROM chat_documents
      WHERE document_id = ${documentId}
      LIMIT 1
    `.pipe(mapError("get"));
      const row = rows[0];
      if (row === undefined) return Option.none();
      return Option.some(decodeRow(row));
    },
  );

  const listByThread: ChatDocumentStore["Service"]["listByThread"] = Effect.fn(
    "ChatDocumentStore.listByThread",
  )(function* (threadId) {
    const rows = yield* sql`
      SELECT
        document_id AS "documentId",
        project_id AS "projectId",
        thread_id AS "threadId",
        logical_name AS "logicalName",
        file_name AS "fileName",
        format,
        template,
        relative_path AS "relativePath",
        absolute_path AS "absolutePath",
        size_bytes AS "sizeBytes",
        build_id AS "buildId",
        created_at AS "createdAt",
        updated_at AS "updatedAt",
        deleted_at AS "deletedAt"
      FROM chat_documents
      WHERE thread_id = ${threadId} AND deleted_at IS NULL
      ORDER BY updated_at DESC
    `.pipe(mapError("listByThread"));
    return rows.map((row) => decodeRow(row));
  });

  const projectKind: ChatDocumentStore["Service"]["projectKind"] = Effect.fn(
    "ChatDocumentStore.projectKind",
  )(function* (projectId) {
    const rows = yield* sql<{ readonly kind: string | null }>`
      SELECT kind FROM projection_projects WHERE project_id = ${projectId} LIMIT 1
    `.pipe(mapError("projectKind"));
    const row = rows[0];
    if (row === undefined) return Option.none();
    return Option.some(row.kind === "chat" ? ("chat" as const) : ("code" as const));
  });

  return ChatDocumentStore.of({ findLive, register, get, listByThread, projectKind });
});

export const layer = Layer.effect(ChatDocumentStore, make);
