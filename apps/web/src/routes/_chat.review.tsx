import { createFileRoute } from "@tanstack/react-router";

import { NeedsYouPage } from "../components/review/NeedsYouPage";

export const Route = createFileRoute("/_chat/review")({
  validateSearch: (raw: Record<string, unknown>): { readonly id?: string } =>
    typeof raw.id === "string" && raw.id.length > 0 ? { id: raw.id } : {},
  component: NeedsYouPage,
});
