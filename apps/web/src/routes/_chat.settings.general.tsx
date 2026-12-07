import { createFileRoute } from "@tanstack/react-router";
import { ConsolidatedGeneralSettingsPanel } from "../components/settings/ConsolidatedSettingsPanels";

export const Route = createFileRoute("/_chat/settings/general")({
  component: ConsolidatedGeneralSettingsPanel,
});
