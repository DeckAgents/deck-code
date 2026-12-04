import type { ReactNode } from "react";

/** A section title with an optional muted line beneath it. */
export function SectionHeading({
  title,
  subtitle,
}: {
  readonly title: ReactNode;
  readonly subtitle?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-semibold text-base tracking-tight text-foreground">{title}</h2>
      {subtitle ? <p className="text-muted-foreground text-sm">{subtitle}</p> : null}
    </div>
  );
}
