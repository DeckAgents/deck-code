import { useNavigate } from "@tanstack/react-router";
import { useGT } from "gt-react";
import { BlocksIcon, FolderPlusIcon, SquarePenIcon } from "lucide-react";

import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "../ui/sidebar";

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
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();

  const handleCustomizeClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to: "/customize" });
  };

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
      <SidebarMenuItem>
        <SidebarMenuButton type="button" onClick={handleCustomizeClick}>
          <BlocksIcon />
          <span>{gt("Customize")}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
