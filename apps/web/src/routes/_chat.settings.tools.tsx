import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_chat/settings/tools")({
  beforeLoad: () => {
    throw redirect({ to: "/settings/system" });
  },
});
