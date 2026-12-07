import type { ReactNode } from "react";

export interface PillTabOption<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
  readonly icon?: ReactNode;
}

/**
 * Segmented pill tab control. `aria-selected` carries the state for tests and
 * assistive tech; the active pill is raised with subtle elevation in both light and dark themes.
 */
export function PillTabs<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  readonly options: ReadonlyArray<PillTabOption<T>>;
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly label?: string;
}) {
  return (
    <div
      aria-label={label}
      className="inline-flex items-center rounded-lg border border-border/70 bg-muted/45 p-0.5"
      role="tablist"
    >
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            aria-selected={selected}
            className={`inline-flex cursor-default items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              selected
                ? "bg-background text-foreground shadow-xs dark:bg-secondary"
                : "text-muted-foreground hover:text-foreground"
            }`}
            role="tab"
            type="button"
            onClick={() => onChange(option.value)}
          >
            {option.icon ? <span className="shrink-0">{option.icon}</span> : null}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
