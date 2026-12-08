import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Safety audit record, skill scan cache, and local project understanding index state.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS safety_audit_log (
      entry_id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      skill_name TEXT NOT NULL,
      project_title TEXT,
      thread_id TEXT,
      detail TEXT NOT NULL,
      result TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS safety_audit_log_created
    ON safety_audit_log (created_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS skill_scan_results (
      skill_key TEXT PRIMARY KEY,
      verified INTEGER NOT NULL DEFAULT 0,
      findings_json TEXT NOT NULL DEFAULT '[]',
      version TEXT NOT NULL DEFAULT '',
      scanned_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS project_understanding_state (
      project_id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'idle',
      progress_percent INTEGER NOT NULL DEFAULT 0,
      paused INTEGER NOT NULL DEFAULT 0,
      disabled INTEGER NOT NULL DEFAULT 0,
      file_count INTEGER NOT NULL DEFAULT 0,
      symbol_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS project_understanding_files (
      project_id TEXT NOT NULL,
      relative_path TEXT NOT NULL,
      mtime_ms INTEGER NOT NULL,
      symbols_json TEXT NOT NULL DEFAULT '[]',
      imports_json TEXT NOT NULL DEFAULT '[]',
      keywords_text TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (project_id, relative_path)
    )
  `;
});
