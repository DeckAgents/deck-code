import JSZip from "jszip";

/**
 * Read a named entry from a ZIP (or return undefined). `nameMatch` receives the
 * entry name and returns true. Rejects zip-slip by construction (we never write
 * entries to disk; we read them in-memory).
 */
export async function readZipEntryJson(
  zipPath: string,
  nameMatch: (name: string) => boolean,
): Promise<unknown | undefined> {
  try {
    const { readFile } = await import("node:fs/promises");
    const buffer = await readFile(zipPath);
    const zip = await JSZip.loadAsync(buffer);
    const names = Object.keys(zip.files);
    const match = names.find((n) => !zip.files[n]!.dir && nameMatch(n));
    if (match === undefined) return undefined;
    const text = await zip.files[match]!.async("string");
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Read every JSON entry matching a predicate. */
export async function readZipEntriesJson(
  zipPath: string,
  nameMatch: (name: string) => boolean,
): Promise<unknown[]> {
  try {
    const { readFile } = await import("node:fs/promises");
    const buffer = await readFile(zipPath);
    const zip = await JSZip.loadAsync(buffer);
    const out: unknown[] = [];
    for (const name of Object.keys(zip.files)) {
      const entry = zip.files[name]!;
      if (entry.dir || !nameMatch(name)) continue;
      if (name.includes("..") || name.startsWith("/") || /^[a-zA-Z]:[\\/]/.test(name)) continue;
      try {
        out.push(JSON.parse(await entry.async("string")));
      } catch {
        // skip
      }
    }
    return out;
  } catch {
    return [];
  }
}

export async function isZip(path: string): Promise<boolean> {
  try {
    const { readFile } = await import("node:fs/promises");
    const fd = await readFile(path, { flag: "r" });
    return fd.length >= 4 && fd[0] === 0x50 && fd[1] === 0x4b;
  } catch {
    return false;
  }
}
