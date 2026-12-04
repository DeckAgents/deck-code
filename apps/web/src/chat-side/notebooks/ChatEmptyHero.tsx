import { workspaceAreaProps } from "../../lib/workspaceFocus";
import { T, useGT } from "gt-react";
import { BookOpenIcon } from "lucide-react";

import { isElectron } from "../../env";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../../components/ui/empty";
import { SidebarInset } from "../../components/ui/sidebar";
import { WorkspacePageHeader } from "../../components/WorkspacePageHeader";

export function ChatEmptyHero() {
  const gt = useGT();
  const contentArea = workspaceAreaProps("home", 1, gt("Home"));
  return (
    <SidebarInset
      {...contentArea}
      role="main"
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background">
        {isElectron ? <WorkspacePageHeader electron /> : null}
        <Empty size="hero" className="flex-1">
          <div className="w-full max-w-lg px-8 py-12">
            <EmptyHeader className="max-w-none">
              <EmptyTitle>
                <T>Pick a notebook or start a new chat.</T>
              </EmptyTitle>
              <EmptyDescription>
                <T>
                  Notebooks keep conversations and generated files together. New files are saved
                  under Documents/Deck Code.
                </T>
              </EmptyDescription>
              <a
                href="https://deckcode.app/docs/notebooks"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                <BookOpenIcon className="size-3.5" />
                <T>Learn about notebooks</T>
              </a>
            </EmptyHeader>
          </div>
        </Empty>
      </div>
    </SidebarInset>
  );
}
