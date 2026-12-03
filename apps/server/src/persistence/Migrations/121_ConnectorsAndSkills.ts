import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Global Composio connector connections and per-skill enablement/source metadata.
 */
export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS connector_connections (
      connector_id TEXT PRIMARY KEY,
      composio_toolkit_slug TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'other',
      logo_url TEXT,
      composio_account_id TEXT,
      status TEXT NOT NULL DEFAULT 'disconnected',
      account_label TEXT,
      permission_mode TEXT NOT NULL DEFAULT 'ask_write',
      last_error TEXT,
      updated_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS skill_preferences (
      skill_id TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 1,
      source TEXT NOT NULL DEFAULT 'custom',
      source_url TEXT,
      updated_at TEXT NOT NULL
    )
  `;
});
