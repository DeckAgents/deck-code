import { useGT } from "gt-react";
import { FolderPlusIcon, SquarePenIcon } from "lucide-react";

import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../ui/sidebar";

export interface SidebarThreadHeaderProps {
  onNewConversation: () => void;
  onNewProject: () => void;
  newProjectPending?: boolean;
}

export function SidebarThreadHeader({
  onNewConversation,
  onNewProject,
  newProjectPending = false,
}: SidebarThreadHeaderProps) {
  const gt = useGT();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton type="button" onClick={onNewConversation}>
          <SquarePenIcon />
          <span>{gt("New conversation")}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton type="button" disabled={newProjectPending} onClick={onNewProject}>
          <FolderPlusIcon />
          <span>{gt("New project")}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
