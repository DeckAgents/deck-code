import { createFileRoute } from "@tanstack/react-router";
import { MemorySettingsPanel } from "../chat-side/memory-ui/MemorySettingsPanel";

export const Route = createFileRoute("/_chat/settings/memory")({
  component: MemorySettingsPanel,
});
