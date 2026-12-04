import type { ReactNode } from "react";

export interface PillTabOption<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
}

/**
 * The rounded pill tab control from Customize. `aria-selected` carries the state for tests and
 * assistive tech; the active pill is the raised background with the hairline shadow.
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
      className="inline-flex items-center rounded-full border border-border/80 bg-muted/40 p-0.5"
      role="tablist"
    >
      {options.map((option) => (
        <button
          key={option.value}
          aria-selected={value === option.value}
          className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
            value === option.value
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
          role="tab"
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
