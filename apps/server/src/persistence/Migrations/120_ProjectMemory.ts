import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Durable, project-wide notes that outlive a thread: facts, conventions, architecture notes,
 * decisions and one summary per thread. SQLite is the store of record so writing memory never
 * touches the working tree; a compact recall block is injected into a thread's first prompt.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS project_memories (
      memory_id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      source_thread_id TEXT,
      pinned INTEGER NOT NULL DEFAULT 0,
      importance INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  // Recall reads one project's rows newest first.
  yield* sql`
    CREATE INDEX IF NOT EXISTS project_memories_project
    ON project_memories (project_id, kind, importance DESC, updated_at DESC)
  `;
});
