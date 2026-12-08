import { describe, expect, it } from "vite-plus/test";
import { computeReviewRiskLabels } from "./RiskScoring.ts";

describe("RiskScoring", () => {
  it("flags all five plain-language risk labels when triggered", () => {
    const labels = computeReviewRiskLabels({
      changedPaths: ["src/auth/login.ts", "package.json"],
      additions: 320,
      deletions: 120,
      testsStatus: "failed",
      mergeConflictLikely: true,
      diffPatch: "+const key = 'sk-1234567890abcdefghijklmno';",
    });
    expect(labels.map((l) => l.kind)).toEqual([
      "sensitive_files",
      "large_change",
      "tests_missing_or_failed",
      "merge_conflict_likely",
      "possible_secret",
    ]);
    for (const label of labels) {
      expect(label.explanation.length).toBeGreaterThan(10);
    }
  });

  it("supports configurable large-change threshold and returns empty for clean small tested diffs", () => {
    const clean = computeReviewRiskLabels({
      changedPaths: ["src/components/Button.tsx"],
      additions: 25,
      deletions: 10,
      testsStatus: "passed",
      diffPatch: "+export const Button = () => <button />;",
    });
    expect(clean).toEqual([]);

    const customThreshold = computeReviewRiskLabels({
      changedPaths: ["src/components/Button.tsx"],
      additions: 40,
      deletions: 15,
      largeChangeThreshold: 50,
      testsStatus: "passed",
    });
    expect(customThreshold.map((l) => l.kind)).toEqual(["large_change"]);
  });
});
