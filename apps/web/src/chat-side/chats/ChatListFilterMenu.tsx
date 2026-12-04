import { useGT, useMessages } from "gt-react";
import { CheckIcon, ListFilterIcon } from "lucide-react";

import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../../components/ui/menu";
import { cn } from "~/lib/utils";
import {
  CHAT_LIST_FILTER_OPTIONS,
  isChatListFilterActive,
  isChatListFilterOptionChecked,
  type ChatListFilterOptionId,
  type ChatListFilterState,
} from "./chatList.logic";

export interface ChatListFilterMenuProps {
  readonly state: ChatListFilterState;
  readonly onSelectOption: (option: ChatListFilterOptionId) => void;
}

export function ChatListFilterMenu({ state, onSelectOption }: ChatListFilterMenuProps) {
  const gt = useGT();
  const messages = useMessages();
  const active = isChatListFilterActive(state);
  return (
    <Menu>
      <MenuTrigger
        render={
          <button
            type="button"
            aria-label={gt("Filter chats")}
            className={cn(
              "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none transition-colors hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              active ? "text-sidebar-foreground" : "text-sidebar-muted-foreground",
            )}
          />
        }
      >
        <ListFilterIcon aria-hidden="true" className="size-3.5" />
      </MenuTrigger>
      <MenuPopup align="end" side="bottom">
        {CHAT_LIST_FILTER_OPTIONS.map((option) => {
          const checked = isChatListFilterOptionChecked(state, option.id);
          return (
            <MenuItem
              key={option.id}
              onClick={() => onSelectOption(option.id)}
              aria-checked={checked}
            >
              <CheckIcon
                aria-hidden="true"
                className={cn("size-3.5 shrink-0", checked ? "opacity-100" : "opacity-0")}
              />
              <span>{messages(option.label)}</span>
            </MenuItem>
          );
        })}
      </MenuPopup>
    </Menu>
  );
}
