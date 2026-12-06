import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Extends `chat_documents` to support artifacts created across both Chat and Code modes:
 * - Adds `source_mode` (`'chat'` | `'code'`) so artifacts record which mode produced them.
 * - Drops the basename-only unique index (`chat_documents_project_file`) because Code repositories
 *   can legitimately contain identically named documents in different subdirectories (e.g.
 *   `docs/spec.pdf` and `exports/spec.pdf`); uniqueness is enforced by `chat_documents_project_logical`
 *   on `(project_id, logical_name) WHERE deleted_at IS NULL`.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const columns = yield* sql<{ readonly name: string }>`
    SELECT name FROM pragma_table_info('chat_documents')
  `;
  if (!columns.some((column) => column.name === "source_mode")) {
    yield* sql`ALTER TABLE chat_documents ADD COLUMN source_mode TEXT NOT NULL DEFAULT 'chat'`;
  }

  yield* sql`DROP INDEX IF EXISTS chat_documents_project_file`;
});
