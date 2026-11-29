import type { ReactNode } from "react";

/**
 * A labelled group in the boring sidebar, such as Projects or Conversations.
 * The label is static; only the trailing action is interactive.
 */
export function SidebarSectionLabel(props: {
  label: string;
  action?: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
  };
}) {
  return (
    <li data-thread-selection-safe className="list-none px-2 pt-2 pb-1 first:pt-0">
      <div className="flex h-7 items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-sidebar-muted-foreground">
          {props.label}
        </span>
        {props.action ? (
          <button
            type="button"
            aria-label={props.action.label}
            onClick={props.action.onClick}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-sidebar-muted-foreground outline-none transition-colors hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {props.action.icon}
          </button>
        ) : null}
      </div>
    </li>
  );
}
