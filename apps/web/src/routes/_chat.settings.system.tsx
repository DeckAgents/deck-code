import { createFileRoute } from "@tanstack/react-router";
import { ConsolidatedSystemSettingsPanel } from "../components/settings/ConsolidatedSettingsPanels";

export const Route = createFileRoute("/_chat/settings/system")({
  component: ConsolidatedSystemSettingsPanel,
});
