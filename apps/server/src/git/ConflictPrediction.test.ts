import { describe, expect, it } from "vite-plus/test";
import { parseMergeTreeConflicts } from "./ConflictPrediction.ts";

describe("ConflictPrediction", () => {
  it("extracts conflicting files from git merge-tree output", () => {
    const output = [
      "abc123def456",
      "100644 deadbeef 1\tsrc/a.ts",
      "CONFLICT (content): Merge conflict in src/a.ts",
      "CONFLICT (add/add): Merge conflict in src/b.ts",
      "CONFLICT (modify/delete): src/c.ts deleted in HEAD and modified in feat.",
    ].join("\n");

    expect(parseMergeTreeConflicts(output)).toEqual({
      hasConflicts: true,
      files: ["src/a.ts", "src/b.ts", "src/c.ts"],
    });
  });

  it("returns no conflicts for a clean merge-tree output", () => {
    expect(parseMergeTreeConflicts("4b825dc642cb6eb9a060e54bf8d69288fbee4904\n")).toEqual({
      hasConflicts: false,
      files: [],
    });
  });
});
