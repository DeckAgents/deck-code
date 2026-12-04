import { useGT, useMessages } from "gt-react";
import { MoreHorizontalIcon } from "lucide-react";

import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../../components/ui/menu";
import { CHAT_ROW_MENU_ACTIONS } from "./chatList.logic";

export interface ChatRowMenuProps {
  readonly chatTitle: string;
  readonly disabled?: boolean;
  readonly onRename: () => void;
  readonly onDelete: () => void;
}

export function ChatRowMenu({ chatTitle, disabled = false, onRename, onDelete }: ChatRowMenuProps) {
  const gt = useGT();
  const messages = useMessages();
  return (
    <Menu>
      <MenuTrigger
        render={
          <button
            type="button"
            aria-label={gt("Actions for {title}", { title: chatTitle })}
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
            }}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-sidebar-muted-foreground opacity-0 outline-none transition-opacity hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring group-hover/chat-row:opacity-100 group-focus-within/chat-row:opacity-100 data-[popup-open]:opacity-100"
          />
        }
      >
        <MoreHorizontalIcon aria-hidden="true" className="size-3.5" />
      </MenuTrigger>
      <MenuPopup align="end" side="bottom">
        {CHAT_ROW_MENU_ACTIONS.map((action) => (
          <MenuItem
            key={action.id}
            variant={action.id === "delete" ? "destructive" : "default"}
            onClick={(event) => {
              event.stopPropagation();
              if (action.id === "rename") {
                onRename();
              } else {
                onDelete();
              }
            }}
          >
            <span>{messages(action.label)}</span>
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu>
  );
}
