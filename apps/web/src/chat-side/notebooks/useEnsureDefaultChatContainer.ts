import { scopeProjectRef } from "@deckcode/client-runtime/environment";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@deckcode/client-runtime/state/runtime";
import {
  DEFAULT_CHAT_CONTAINER_TITLE,
  type EnvironmentId,
  type ScopedProjectRef,
} from "@deckcode/contracts";
import { msg } from "gt-react";

import { stackedThreadToast, toastManager } from "../../components/ui/toast";
import { m } from "../../i18n/messages";
import { readProjects, waitForProject } from "../../state/entities";
import { projectEnvironment } from "../../state/projects";
import { useAtomCommand } from "../../state/use-atom-command";
import { findDefaultChatContainer } from "./defaultChatContainer";

const inflightByEnvironment = new Map<EnvironmentId, Promise<ScopedProjectRef | null>>();

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message.trim().length > 0
    ? error.message
    : m(msg("An error occurred."));
}

/**
 * Lazily ensures the environment's default `Chats` container exists and is loaded in the client
 * store. Concurrent callers for the same environment share one in-flight request.
 */
export function useEnsureDefaultChatContainer() {
  const createNotebook = useAtomCommand(projectEnvironment.createNotebook, {
    reportFailure: false,
  });

  return (
    environmentId: EnvironmentId,
    options?: { readonly silent?: boolean },
  ): Promise<ScopedProjectRef | null> => {
    const existing = findDefaultChatContainer(readProjects(), environmentId);
    if (existing !== null) {
      return Promise.resolve(scopeProjectRef(existing.environmentId, existing.id));
    }
    const inflight = inflightByEnvironment.get(environmentId);
    if (inflight !== undefined) return inflight;

    const promise = (async (): Promise<ScopedProjectRef | null> => {
      // Re-check after entering async boundary in case a snapshot arrived concurrently.
      const fresh = findDefaultChatContainer(readProjects(), environmentId);
      if (fresh !== null) {
        return scopeProjectRef(fresh.environmentId, fresh.id);
      }
      // Once the dedicated `projects.ensureDefaultChat` RPC (backed by
      // `ProjectService.ensureDefaultChatContainer`) is exposed on `projectEnvironment`,
      // swap this single call to invoke it directly.
      const result = await createNotebook({
        environmentId,
        input: { title: DEFAULT_CHAT_CONTAINER_TITLE },
      });
      if (result._tag === "Failure") {
        if (!options?.silent && !isAtomCommandInterrupted(result)) {
          toastManager.add(
            stackedThreadToast({
              type: "error",
              title: m(msg("Could not start a chat")),
              description: errorMessage(squashAtomCommandFailure(result)),
            }),
          );
        }
        return null;
      }
      const projectRef = scopeProjectRef(environmentId, result.value.projectId);
      await waitForProject(projectRef, 10_000).catch(() => null);
      return projectRef;
    })().finally(() => {
      if (inflightByEnvironment.get(environmentId) === promise) {
        inflightByEnvironment.delete(environmentId);
      }
    });

    inflightByEnvironment.set(environmentId, promise);
    return promise;
  };
}
