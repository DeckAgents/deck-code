import { useAtomValue } from "@effect/atom-react";
import { useEffect, useRef } from "react";

import { primaryEnvironmentIdAtom } from "../../state/primaryEnvironment";
import {
  primaryServerProvidersAtom,
  primaryServerSettingsAtom,
  serverEnvironment,
} from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { computePerModeDefaultModelPatch } from "./freeEngine";

/**
 * Persists `chatDefaultModelSelection` (first free OpenCode model) and `codeDefaultModelSelection`
 * (coding model) once on a profile where either is absent. Chat and Code never share a default.
 */
export function usePerModeDefaultModels(enabled: boolean): void {
  const environmentId = useAtomValue(primaryEnvironmentIdAtom);
  const providers = useAtomValue(primaryServerProvidersAtom);
  const settings = useAtomValue(primaryServerSettingsAtom);
  const updateSettings = useAtomCommand(serverEnvironment.updateSettings, {
    reportFailure: false,
  });
  const persistedKeyRef = useRef<string | null>(null);

  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- persists one-time per-mode default model selections when providers settle on a fresh profile
  useEffect(() => {
    if (!enabled || environmentId === null || providers.length === 0) return;
    const patch = computePerModeDefaultModelPatch(settings, providers);
    if (patch === null) return;
    const key = `${environmentId}:${patch.chatDefaultModelSelection?.model ?? ""}:${patch.codeDefaultModelSelection?.model ?? ""}`;
    if (persistedKeyRef.current === key) return;
    persistedKeyRef.current = key;
    void updateSettings({ environmentId, input: { patch } }).catch(() => {
      if (persistedKeyRef.current === key) {
        persistedKeyRef.current = null;
      }
    });
  }, [enabled, environmentId, providers, settings, updateSettings]);
}
