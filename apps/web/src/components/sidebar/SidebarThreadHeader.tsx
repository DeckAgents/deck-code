import { useNavigate } from "@tanstack/react-router";
import { useGT } from "gt-react";
import { FolderPlusIcon, SquarePenIcon } from "lucide-react";

import { resolveChatSideActionLabels } from "../../chat-side/mode/chatSideMode";
import { ChatSideModeSwitch } from "../../chat-side/mode/ChatSideModeSwitch";
import { useChatSideMode } from "../../chat-side/mode/useChatSideMode";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "../ui/sidebar";

function CustomizeBlocksIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2" />
      <rect
        x="14"
        y="2"
        width="8"
        height="8"
        rx="1"
        stroke="var(--primary)"
        fill="var(--primary)"
        fillOpacity={0.25}
      />
    </svg>
  );
}

export interface SidebarThreadHeaderProps {
  onNewConversation: () => void;
  onNewProject: () => void;
  onNewNotebook: () => void;
  newProjectPending?: boolean;
  newNotebookPending?: boolean;
}

export function SidebarThreadHeader({
  onNewConversation,
  onNewProject,
  onNewNotebook,
  newProjectPending = false,
  newNotebookPending = false,
}: SidebarThreadHeaderProps) {
  const gt = useGT();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();
  const { mode } = useChatSideMode();
  const chatMode = mode === "chat";
  const actionLabels = resolveChatSideActionLabels(mode);

  const handleCustomizeClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to: "/customize" });
  };

  return (
    <>
      <ChatSideModeSwitch />
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton type="button" onClick={onNewConversation}>
            <SquarePenIcon />
            <span>{gt(actionLabels.newThread)}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton
            type="button"
            disabled={chatMode ? newNotebookPending : newProjectPending}
            onClick={chatMode ? onNewNotebook : onNewProject}
          >
            <FolderPlusIcon />
            <span>{gt(actionLabels.newProject)}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton type="button" onClick={handleCustomizeClick}>
            <CustomizeBlocksIcon />
            <span>{gt("Customize")}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </>
  );
}
