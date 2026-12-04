import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * One project per profile is the default chat container. The flag is a projection column so the
 * sidebar and memory scoping can read it without another query; absent/0 means an ordinary
 * notebook or a Code project.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const columns = yield* sql<{ readonly name: string }>`
    SELECT name FROM pragma_table_info('projection_projects')
  `;
  if (!columns.some((column) => column.name === "is_default_chat")) {
    yield* sql`
      ALTER TABLE projection_projects
      ADD COLUMN is_default_chat INTEGER NOT NULL DEFAULT 0
    `;
  }
});
