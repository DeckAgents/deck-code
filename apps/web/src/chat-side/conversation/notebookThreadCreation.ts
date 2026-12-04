import type {
  ModelSelection,
  ProviderInteractionMode,
  ProjectId,
  RuntimeMode,
  ThreadId,
} from "@deckcode/contracts";

/**
 * A notebook thread is created as an ordinary project conversation with no checkout: no branch,
 * no worktree path and therefore no workspace preparation. Its model resolves like any
 * conversation, falling back to the project default when nothing is selected yet.
 */
export interface NotebookThreadCreationInput {
  readonly threadId: ThreadId;
  readonly projectId: ProjectId;
  readonly title: string;
  readonly selectedModelSelection: ModelSelection | null | undefined;
  readonly projectDefaultModelSelection: ModelSelection | null | undefined;
  readonly fallbackModelSelection: ModelSelection;
  readonly runtimeMode: RuntimeMode;
  readonly interactionMode: ProviderInteractionMode;
}

export interface NotebookThreadCreationPayload {
  readonly threadId: ThreadId;
  readonly projectId: ProjectId;
  readonly title: string;
  readonly modelSelection: ModelSelection;
  readonly runtimeMode: RuntimeMode;
  readonly interactionMode: ProviderInteractionMode;
  readonly branch: null;
  readonly worktreePath: null;
}

export function buildNotebookThreadCreation(
  input: NotebookThreadCreationInput,
): NotebookThreadCreationPayload {
  return {
    threadId: input.threadId,
    projectId: input.projectId,
    title: input.title,
    modelSelection:
      input.selectedModelSelection ??
      input.projectDefaultModelSelection ??
      input.fallbackModelSelection,
    runtimeMode: input.runtimeMode,
    interactionMode: input.interactionMode,
    branch: null,
    worktreePath: null,
  };
}
