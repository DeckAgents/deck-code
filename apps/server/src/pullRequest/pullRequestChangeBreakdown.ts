import type { PullRequestChangeBreakdown } from "@deckcode/contracts";
import { summarizeChangedFiles } from "@deckcode/shared/changedFileKind";
import type { ProviderFileStats } from "@deckcode/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
