import { createFileRoute } from "@tanstack/react-router";
import { ConsolidatedAppearanceSettingsPanel } from "../components/settings/ConsolidatedSettingsPanels";

export const Route = createFileRoute("/_chat/settings/appearance")({
  component: ConsolidatedAppearanceSettingsPanel,
});
