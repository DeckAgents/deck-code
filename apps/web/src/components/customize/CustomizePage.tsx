import { useNavigate, useSearch } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import { useState } from "react";

import { usePrimaryEnvironmentId } from "../../state/environments";
import { Input } from "../ui/input";
import { SidebarInset } from "../ui/sidebar";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import { ConnectorsTab } from "./ConnectorsTab";
import { SkillsTab } from "./SkillsTab";

export type CustomizeTab = "connectors" | "skills";

export interface CustomizeSearch {
  readonly tab?: CustomizeTab;
}

export function CustomizePage() {
  const search = useSearch({ from: "/_chat/customize" });
  const navigate = useNavigate();
  const gt = useGT();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const activeTab: CustomizeTab = search.tab === "skills" ? "skills" : "connectors";

  const [searchQuery, setSearchQuery] = useState("");

  const setTab = (tab: CustomizeTab) => {
    setSearchQuery("");
    void navigate({
      to: "/customize",
      search: { tab },
      replace: true,
    });
  };

  return (
    <SidebarInset className="flex h-full min-h-0 flex-col overflow-hidden">
      <WorkspacePageHeader>
        <h1 className="font-semibold text-base tracking-tight">
          <T>Customize</T>
        </h1>
      </WorkspacePageHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 scrollbar-gutter-both">
        <div className="mx-auto flex w-full max-w-(--chat-content-max-width) flex-col gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-lg tracking-tight text-foreground">
                <T>Customizations</T>
              </h2>

              <div
                className="inline-flex items-center rounded-full border border-border/80 bg-muted/40 p-0.5"
                role="tablist"
              >
                <button
                  aria-selected={activeTab === "connectors"}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    activeTab === "connectors"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  role="tab"
                  type="button"
                  onClick={() => setTab("connectors")}
                >
                  <T>Plugins</T>
                </button>
                <button
                  aria-selected={activeTab === "skills"}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    activeTab === "skills"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  role="tab"
                  type="button"
                  onClick={() => setTab("skills")}
                >
                  <T>Skills</T>
                </button>
              </div>
            </div>

            <Input
              placeholder={
                activeTab === "connectors" ? gt("Search plugins...") : gt("Search skills...")
              }
              size="default"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {!primaryEnvironmentId ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              <T>Connect to a Deck Code environment to manage plugins and skills.</T>
            </div>
          ) : activeTab === "connectors" ? (
            <ConnectorsTab
              environmentId={primaryEnvironmentId}
              searchQuery={searchQuery}
            />
          ) : (
            <SkillsTab
              environmentId={primaryEnvironmentId}
              searchQuery={searchQuery}
            />
          )}
        </div>
      </div>
    </SidebarInset>
  );
}
