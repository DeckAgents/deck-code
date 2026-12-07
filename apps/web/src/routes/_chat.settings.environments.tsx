import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_chat/settings/environments")({
  beforeLoad: () => {
    throw redirect({ to: "/settings/system" });
  },
});
