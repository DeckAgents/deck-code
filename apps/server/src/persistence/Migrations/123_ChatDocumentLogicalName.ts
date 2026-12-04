import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Chat documents gain a `logical_name`: the requested (sanitized) name that identifies a notebook's
 * document across rebuilds. `file_name` stays the on-disk name, which can differ after a collision
 * (`report.docx` requested next to a user file lands as `report (2).docx`); the logical name keeps
 * a rebuild of the same request updating that one row instead of colliding again.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const columns = yield* sql<{ readonly name: string }>`
    SELECT name FROM pragma_table_info('chat_documents')
  `;
  if (!columns.some((column) => column.name === "logical_name")) {
    yield* sql`ALTER TABLE chat_documents ADD COLUMN logical_name TEXT NOT NULL DEFAULT ''`;
    // Rows written before this column existed were registered under their on-disk name, which was
    // also their requested name; backfill keeps those rebuilds working.
    yield* sql`UPDATE chat_documents SET logical_name = file_name WHERE logical_name = ''`;
  }

  yield* sql`
    CREATE UNIQUE INDEX IF NOT EXISTS chat_documents_project_logical
    ON chat_documents (project_id, logical_name) WHERE deleted_at IS NULL
  `;
});
