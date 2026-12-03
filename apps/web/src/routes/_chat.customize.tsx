import { createFileRoute } from "@tanstack/react-router";

import { CustomizePage, type CustomizeSearch } from "../components/customize/CustomizePage";

export const Route = createFileRoute("/_chat/customize")({
  validateSearch: (raw: Record<string, unknown>): CustomizeSearch =>
    raw.tab === "skills" || raw.tab === "connectors" ? { tab: raw.tab } : {},
  component: CustomizePage,
});
