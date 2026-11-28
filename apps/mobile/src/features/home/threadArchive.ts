import {
  threadRuntimeCanArchive,
  type ThreadRuntimeSummary,
} from "@deckcode/client-runtime/state/models";

export function threadCanArchive(runtime: ThreadRuntimeSummary | null | undefined): boolean {
  return threadRuntimeCanArchive(runtime);
}
