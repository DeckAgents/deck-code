import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Memory v2: structured categories, source/confidence metadata, pinning, sensitivity,
 * supersession history, and a directly editable user profile table.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const columns = yield* sql<{ readonly name: string }>`
    SELECT name FROM pragma_table_info('memory_facts')
  `;
  const existing = new Set(columns.map((c) => c.name));

  if (!existing.has("category")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN category TEXT NOT NULL DEFAULT 'about_me'`;
  }
  if (!existing.has("source")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN source TEXT NOT NULL DEFAULT 'stated'`;
  }
  if (!existing.has("confidence")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN confidence TEXT NOT NULL DEFAULT 'certain'`;
  }
  if (!existing.has("pinned")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0`;
  }
  if (!existing.has("sensitive")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN sensitive INTEGER NOT NULL DEFAULT 0`;
  }
  if (!existing.has("superseded_by")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN superseded_by TEXT`;
  }
  if (!existing.has("superseded_at")) {
    yield* sql`ALTER TABLE memory_facts ADD COLUMN superseded_at TEXT`;
  }

  // Backfill sensible categories from existing `kind` and `scope` values.
  yield* sql`
    UPDATE memory_facts
    SET category = CASE
      WHEN scope = 'work' THEN 'project'
      WHEN kind = 'preference' THEN 'taste'
      WHEN kind IN ('convention', 'decision') THEN 'project'
      ELSE 'about_me'
    END
    WHERE category = 'about_me'
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS memory_profile (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;
});
