import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Adds missed-run catch-up tracking to `scheduled_tasks` alongside support for
 * monthly schedules in `schedule_json`. Existing rows default to `skip` and `0`
 * so prior tasks keep their exact behaviour.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const columns = yield* sql<{ readonly name: string }>`
    SELECT name FROM pragma_table_info('scheduled_tasks')
  `;
  const existing = new Set(columns.map((column) => column.name));

  if (!existing.has("missed_run_policy")) {
    yield* sql`
      ALTER TABLE scheduled_tasks
      ADD COLUMN missed_run_policy TEXT NOT NULL DEFAULT 'skip'
    `;
  }

  if (!existing.has("last_run_missed")) {
    yield* sql`
      ALTER TABLE scheduled_tasks
      ADD COLUMN last_run_missed INTEGER NOT NULL DEFAULT 0
    `;
  }
});
