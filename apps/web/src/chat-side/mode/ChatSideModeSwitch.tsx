import { Code2Icon, MessageSquareIcon } from "lucide-react";
import { useRef } from "react";
import { useGT } from "gt-react";
import type { ChatSideMode } from "@deckcode/contracts";

import { CHAT_SIDE_MODES, chatSideModeLabel, resolveChatSideModeKey } from "./chatSideMode";
import { useChatSideMode } from "./useChatSideMode";

/**
 * The Chat | Code switch. Sits above the New button and stays visible while the
 * chat_side feature flag is on. Arrow keys move the selection, matching a radio
 * group; there is deliberately no global keyboard shortcut.
 */
export function ChatSideModeSwitch() {
  const gt = useGT();
  const { available, mode, setMode } = useChatSideMode();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  if (!available) return null;

  const select = (next: ChatSideMode) => {
    setMode(next);
    const index = CHAT_SIDE_MODES.indexOf(next);
    buttonRefs.current[index]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={gt("Workspace mode")}
      className="mx-1 mb-1 grid grid-cols-2 gap-0.5 rounded-md border border-sidebar-border bg-sidebar-row-hover/40 p-0.5"
    >
      {CHAT_SIDE_MODES.map((option, index) => {
        const selected = mode === option;
        const label = chatSideModeLabel(option);
        return (
          <button
            key={option}
            ref={(element) => {
              buttonRefs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => setMode(option)}
            onKeyDown={(event) => {
              const next = resolveChatSideModeKey(mode, event.key);
              if (next === null) return;
              event.preventDefault();
              select(next);
            }}
            className={
              selected
                ? "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm bg-sidebar-row-hover px-2 py-1 text-xs font-medium text-sidebar-foreground shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
                : "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium text-sidebar-muted-foreground outline-none transition-colors hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
            }
          >
            {option === "chat" ? (
              <MessageSquareIcon aria-hidden className="size-3.5 shrink-0" />
            ) : (
              <Code2Icon aria-hidden className="size-3.5 shrink-0" />
            )}
            <span>{gt(label)}</span>
          </button>
        );
      })}
    </div>
  );
}
