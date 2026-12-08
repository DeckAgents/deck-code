import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Memory intelligence: pending suggestions queue with evidence and behavior signal counters.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS memory_suggestions (
      suggestion_id TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      owner_project_id TEXT,
      text TEXT NOT NULL,
      text_key TEXT NOT NULL,
      category TEXT NOT NULL,
      kind TEXT NOT NULL,
      evidence TEXT NOT NULL,
      signal_count INTEGER NOT NULL DEFAULT 1,
      confidence TEXT NOT NULL DEFAULT 'likely',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS memory_suggestions_status
    ON memory_suggestions (status, updated_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS memory_behavior_signals (
      signal_key TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      scope TEXT NOT NULL,
      owner_project_id TEXT,
      text TEXT NOT NULL,
      evidence TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      last_seen_at TEXT NOT NULL
    )
  `;
});
