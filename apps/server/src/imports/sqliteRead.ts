/**
 * One-shot read-only SQLite access. Copies the DB (+ WAL/SHM) to a temp dir so a
 * running source app's lock can't block or corrupt the read. Returns [] on any error.
 */
export async function readSqliteRows(
  dbPath: string,
  sql: string,
  params: ReadonlyArray<unknown> = [],
): Promise<ReadonlyArray<Record<string, unknown>>> {
  const os = await import("node:os");
  const path = await import("node:path");
  const fs = await import("node:fs/promises");
  const { DatabaseSync } = await import("node:sqlite");

  let tempDir: string | undefined;
  let db: InstanceType<typeof DatabaseSync> | undefined;
  try {
    const stat = await fs.stat(dbPath).catch(() => undefined);
    if (stat === undefined || !stat.isFile()) return [];

    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "deck-import-sqlite-"));
    const target = path.join(tempDir, "db.sqlite");
    await fs.copyFile(dbPath, target);
    // Copy WAL + SHM if present so uncheckpointed rows are visible.
    for (const suffix of ["-wal", "-shm"]) {
      await fs.copyFile(dbPath + suffix, target + suffix).catch(() => undefined);
    }

    db = new DatabaseSync(target, { readOnly: true });
    db.exec("PRAGMA busy_timeout = 5000;");
    const stmt = db.prepare(sql);
    const rows = stmt.all(...(params as never[])) as Array<Record<string, unknown>>;
    return rows;
  } catch {
    return [];
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
    if (tempDir !== undefined) {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}

/** List table names in a SQLite db (read-only). */
export async function sqliteTables(dbPath: string): Promise<ReadonlyArray<string>> {
  const rows = await readSqliteRows(dbPath, "SELECT name FROM sqlite_master WHERE type='table'");
  return rows.map((r) => String((r as { name?: unknown }).name ?? "")).filter(Boolean);
}
