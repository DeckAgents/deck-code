import type { EnvironmentProject } from "@deckcode/client-runtime/state/shell";
import type { ComponentType } from "react";

export type ProjectFaviconProject = Pick<
  EnvironmentProject,
  "environmentId" | "workspaceRoot" | "title" | "faviconPath" | "projectIcon"
>;

export function ProjectFavicon(_input: {
  project: ProjectFaviconProject;
  className?: string | undefined;
  fallbackIcon?: ComponentType<{ className?: string }>;
}) {
  return null;
}
