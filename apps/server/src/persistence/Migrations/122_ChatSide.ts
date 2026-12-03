import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Chat side storage: a notebook is a project with `kind = "chat"`, and documents and memory facts
 * each get their own table. `kind` defaults to `'code'`, so existing rows are untouched.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const projectColumns = yield* sql<{ readonly name: string }>`
    SELECT name FROM pragma_table_info('projection_projects')
  `;
  if (!projectColumns.some((column) => column.name === "kind")) {
    yield* sql`ALTER TABLE projection_projects ADD COLUMN kind TEXT NOT NULL DEFAULT 'code'`;
  }

  yield* sql`
    CREATE TABLE IF NOT EXISTS chat_documents (
      document_id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      thread_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      format TEXT NOT NULL,
      template TEXT,
      relative_path TEXT NOT NULL,
      absolute_path TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      build_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    )
  `;
  // One live row per (notebook, file name); a rebuild updates it instead of inserting.
  yield* sql`
    CREATE UNIQUE INDEX IF NOT EXISTS chat_documents_project_file
    ON chat_documents (project_id, file_name) WHERE deleted_at IS NULL
  `;
  yield* sql`
    CREATE INDEX IF NOT EXISTS chat_documents_thread
    ON chat_documents (thread_id, updated_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS memory_facts (
      fact_id TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      owner_project_id TEXT,
      text TEXT NOT NULL,
      text_key TEXT NOT NULL,
      kind TEXT NOT NULL,
      source_label TEXT NOT NULL,
      source_thread_id TEXT,
      importance INTEGER NOT NULL DEFAULT 1,
      learned_at TEXT NOT NULL,
      last_used_at TEXT,
      deleted_at TEXT
    )
  `;
  // Dedupe is per (scope, owner): a work fact may repeat another container's wording.
  yield* sql`
    CREATE UNIQUE INDEX IF NOT EXISTS memory_facts_scope_owner_key
    ON memory_facts (scope, COALESCE(owner_project_id, ''), text_key) WHERE deleted_at IS NULL
  `;
  yield* sql`
    CREATE INDEX IF NOT EXISTS memory_facts_recall
    ON memory_facts (scope, owner_project_id, importance DESC, learned_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS memory_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `;
});
