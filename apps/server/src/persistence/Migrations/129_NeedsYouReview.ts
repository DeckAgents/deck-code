import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Needs You review inbox projection: stores reviewable finished runs with risk labels,
 * test evidence, cost display, and review status transitions.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS review_inbox_items (
      review_id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      run_id TEXT,
      project_id TEXT NOT NULL,
      project_title TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'waiting',
      provider_kind TEXT,
      model TEXT,
      branch TEXT,
      worktree_path TEXT,
      finished_at TEXT NOT NULL,
      duration_ms INTEGER NOT NULL DEFAULT 0,
      files_changed INTEGER NOT NULL DEFAULT 0,
      additions INTEGER NOT NULL DEFAULT 0,
      deletions INTEGER NOT NULL DEFAULT 0,
      tests_status TEXT NOT NULL DEFAULT 'not_run',
      tests_output TEXT,
      pr_url TEXT,
      pr_checks_status TEXT NOT NULL DEFAULT 'none',
      cost_usd REAL,
      summary TEXT NOT NULL DEFAULT '',
      risk_labels_json TEXT NOT NULL DEFAULT '[]',
      diff_patch TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS review_inbox_status_finished
    ON review_inbox_items (status, finished_at DESC)
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS review_inbox_thread
    ON review_inbox_items (thread_id, updated_at DESC)
  `;
});
