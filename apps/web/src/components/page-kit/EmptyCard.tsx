import type { ReactNode } from "react";

/** The dashed empty-state card used by the Customize lists. */
export function EmptyCard({
  message,
  actions,
}: {
  readonly message: ReactNode;
  readonly actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-center">
      <div className="text-muted-foreground text-sm">{message}</div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
