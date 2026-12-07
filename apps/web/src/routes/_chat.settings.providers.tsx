import { createFileRoute } from "@tanstack/react-router";
import { EnvironmentId, ProviderInstanceId } from "@deckcode/contracts";
import { ConsolidatedProvidersSettingsPanel } from "../components/settings/ConsolidatedSettingsPanels";

function SettingsProvidersRoute() {
  const target = Route.useSearch();
  return <ConsolidatedProvidersSettingsPanel {...target} />;
}

export const Route = createFileRoute("/_chat/settings/providers")({
  validateSearch: (raw: Record<string, unknown>) => ({
    ...(typeof raw.environmentId === "string" && raw.environmentId.trim()
      ? { environmentId: EnvironmentId.make(raw.environmentId) }
      : {}),
    ...(typeof raw.instanceId === "string" && raw.instanceId.trim()
      ? { instanceId: ProviderInstanceId.make(raw.instanceId) }
      : {}),
  }),
  component: SettingsProvidersRoute,
});
