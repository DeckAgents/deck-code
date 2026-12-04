import { EllipsisIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "../ui/button";
import { Menu, MenuPopup, MenuTrigger } from "../ui/menu";

/**
 * One row in a two-column list, matching the skill row: icon, title, badge, ellipsis menu, meta
 * line and a trailing control. `menu` renders only when there is something in it.
 */
export function ListRow({
  icon,
  title,
  badge,
  menu,
  meta,
  trailing,
}: {
  readonly icon?: ReactNode;
  readonly title: ReactNode;
  readonly badge?: ReactNode;
  readonly menu?: { readonly label: string; readonly items: ReactNode } | undefined;
  readonly meta?: ReactNode;
  readonly trailing?: ReactNode;
}) {
  return (
    <div className="group flex items-center justify-between gap-3.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/35">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        {icon}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-medium text-foreground text-sm">{title}</span>
            {badge}
            {menu ? (
              <Menu>
                <MenuTrigger
                  render={<Button aria-label={menu.label} size="icon-xs" variant="ghost" />}
                >
                  <EllipsisIcon className="size-4" />
                </MenuTrigger>
                <MenuPopup align="start">{menu.items}</MenuPopup>
              </Menu>
            ) : null}
          </div>
          {meta ? <p className="truncate text-muted-foreground text-xs">{meta}</p> : null}
        </div>
      </div>

      {trailing}
    </div>
  );
}
