import { createFileRoute } from "@tanstack/react-router";
import { ConsolidatedChatSettingsPanel } from "../components/settings/ConsolidatedSettingsPanels";

export const Route = createFileRoute("/_chat/settings/chat")({
  component: ConsolidatedChatSettingsPanel,
});
