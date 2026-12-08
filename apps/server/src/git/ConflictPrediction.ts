export interface ConflictPredictionResult {
  readonly hasConflicts: boolean;
  readonly files: ReadonlyArray<string>;
}

const CONFLICT_IN_RE = /^CONFLICT\s+\([^)]+\):\s+Merge conflict in\s+(.+)$/;
const CONFLICT_MODIFY_DELETE_RE = /^CONFLICT\s+\([^)]+\):\s+(.+?)\s+deleted in\s+/;

/**
 * Parse conflicting file paths from `git merge-tree --write-tree` output.
 */
export function parseMergeTreeConflicts(stdout: string): ConflictPredictionResult {
  const files: Array<string> = [];
  const seen = new Set<string>();

  for (const rawLine of stdout.split("\n")) {
    const line = rawLine.trim();
    if (!line.startsWith("CONFLICT ")) continue;
    const matchIn = line.match(CONFLICT_IN_RE);
    const matchDel = matchIn ? null : line.match(CONFLICT_MODIFY_DELETE_RE);
    const file = (matchIn?.[1] ?? matchDel?.[1] ?? "").trim();
    if (file && !seen.has(file)) {
      seen.add(file);
      files.push(file);
    }
  }

  return {
    hasConflicts: files.length > 0,
    files,
  };
}
