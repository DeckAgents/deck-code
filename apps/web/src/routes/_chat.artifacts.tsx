import { createFileRoute } from "@tanstack/react-router";

import { ArtifactsPage, type ArtifactsSearch } from "../components/artifacts/ArtifactsPage";
import { parseArtifactCategory } from "../components/artifacts/artifactsPage.logic";

export const Route = createFileRoute("/_chat/artifacts")({
  validateSearch: (raw: Record<string, unknown>): ArtifactsSearch => {
    const tab = parseArtifactCategory(raw.tab);
    return tab ? { tab } : {};
  },
  component: ArtifactsPage,
});
