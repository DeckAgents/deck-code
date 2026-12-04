import type { ReactNode } from "react";

/** The page title row: an `h2` on the left and an optional control slot on the right. */
export function PageHeading({
  title,
  right,
}: {
  readonly title: ReactNode;
  readonly right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-semibold text-lg tracking-tight text-foreground">{title}</h2>
      {right}
    </div>
  );
}
