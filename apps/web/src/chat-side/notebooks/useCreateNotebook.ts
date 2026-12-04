import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@deckcode/client-runtime/state/runtime";
import type { EnvironmentId, ProjectId } from "@deckcode/contracts";
import { msg } from "gt-react";

import { stackedThreadToast, toastManager } from "../../components/ui/toast";
import { m } from "../../i18n/messages";
import { projectEnvironment } from "../../state/projects";
import { useAtomCommand } from "../../state/use-atom-command";

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message.trim().length > 0
    ? error.message
    : m(msg("An error occurred."));
}

/** Creates a notebook folder and project; returns the new project id when the folder exists. */
export function useCreateNotebook() {
  const createNotebook = useAtomCommand(projectEnvironment.createNotebook, {
    reportFailure: false,
  });
  return async (environmentId: EnvironmentId, title: string): Promise<ProjectId | null> => {
    const result = await createNotebook({ environmentId, input: { title } });
    if (result._tag === "Failure") {
      if (!isAtomCommandInterrupted(result)) {
        toastManager.add(
          stackedThreadToast({
            type: "error",
            title: m(msg("Could not create the notebook")),
            description: errorMessage(squashAtomCommandFailure(result)),
          }),
        );
      }
      return null;
    }
    return result.value.projectId;
  };
}
