import type { EnvironmentId, ProviderInstanceId } from "@deckcode/contracts";

import { MemorySettingsPanel } from "../../chat-side/memory-ui/MemorySettingsPanel";
import { AppearanceSettingsPanel } from "./AppearanceSettingsPanel";
import { ArchivedThreadsPanel } from "./ArchivedThreadsPanel";
import { KeybindingsSettingsPanel } from "./KeybindingsSettings";
import { ProjectsSettings } from "./ProjectsSettings";
import { ProviderSettingsPanel } from "./ProviderSettingsPanel";
import { SupabaseAccountPanel } from "./SupabaseAccountPanel";
import { SettingsPageContainer } from "./settingsLayout";
import {
  AboutSettingsPanel,
  ChatSettingsPanel,
  GeneralSettingsPanel,
  MaintenanceSettingsPanel,
  ThreadsSettingsPanel,
} from "./SettingsPanels";
import { useSettingsScope } from "./SettingsScopeContext";
import { SourceControlSettingsPanel } from "./SourceControlSettings";
import { VoiceSettingsPanel } from "./VoiceSettingsPanel";

export function ConsolidatedGeneralSettingsPanel() {
  return (
    <SettingsPageContainer>
      <SupabaseAccountPanel />
      <GeneralSettingsPanel />
      <KeybindingsSettingsPanel />
    </SettingsPageContainer>
  );
}

export function ConsolidatedAppearanceSettingsPanel() {
  return (
    <SettingsPageContainer>
      <AppearanceSettingsPanel />
    </SettingsPageContainer>
  );
}

export function ConsolidatedChatSettingsPanel() {
  return (
    <SettingsPageContainer>
      <ChatSettingsPanel />
      <MemorySettingsPanel />
      <VoiceSettingsPanel />
    </SettingsPageContainer>
  );
}

export function ConsolidatedProvidersSettingsPanel(
  target: {
    readonly environmentId?: EnvironmentId;
    readonly instanceId?: ProviderInstanceId;
  } = {},
) {
  const { environment, scope } = useSettingsScope();
  const resolvedEnvironmentId = target.environmentId ?? environment?.environmentId;
  return (
    <SettingsPageContainer className="@container/providers gap-8">
      <ProviderSettingsPanel
        {...(resolvedEnvironmentId ? { environmentId: resolvedEnvironmentId } : {})}
        {...(target.instanceId ? { instanceId: target.instanceId } : {})}
        {...(environment
          ? {
              projectIds:
                scope.kind === "project" || scope.kind === "checkout"
                  ? scope.members
                      .filter((member) => member.environmentId === environment.environmentId)
                      .map((member) => member.id)
                  : [],
              scoped: true,
            }
          : {})}
      />
      <ThreadsSettingsPanel />
    </SettingsPageContainer>
  );
}

export function ConsolidatedProjectsSettingsPanel() {
  return (
    <SettingsPageContainer>
      <ProjectsSettings />
      <SourceControlSettingsPanel />
    </SettingsPageContainer>
  );
}

export function ConsolidatedSystemSettingsPanel() {
  return (
    <SettingsPageContainer>
      <MaintenanceSettingsPanel />
      <ArchivedThreadsPanel />
      <AboutSettingsPanel />
    </SettingsPageContainer>
  );
}
