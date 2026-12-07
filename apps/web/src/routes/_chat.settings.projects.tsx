import { createFileRoute } from "@tanstack/react-router";
import { ConsolidatedProjectsSettingsPanel } from "../components/settings/ConsolidatedSettingsPanels";

export const Route = createFileRoute("/_chat/settings/projects")({
  component: ConsolidatedProjectsSettingsPanel,
});
