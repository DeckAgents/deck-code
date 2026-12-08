import { createFileRoute } from "@tanstack/react-router";
import { SafetySettingsPanel } from "../components/settings/SafetySettingsPanel";

export const Route = createFileRoute("/_chat/settings/safety")({
  component: SafetySettingsPanel,
});
