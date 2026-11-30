import {
  threadRuntimeCanArchive,
  type ThreadRuntimeSummary,
} from "@peacock/client-runtime/state/models";

export function threadCanArchive(runtime: ThreadRuntimeSummary | null | undefined): boolean {
  return threadRuntimeCanArchive(runtime);
}
