import type { PullRequestChangeBreakdown } from "@peacock/contracts";
import { summarizeChangedFiles } from "@peacock/shared/changedFileKind";
import type { ProviderFileStats } from "@peacock/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
