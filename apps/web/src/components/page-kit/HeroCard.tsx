import type { ReactNode } from "react";

export interface HeroAction {
  readonly icon: ReactNode;
  readonly label: string;
  readonly onClick: () => void;
}

const ART_BUTTON_CLASSES = [
  "-rotate-6 translate-y-1 border-primary shadow-lg ring-2 ring-primary/40",
  "rotate-3 -translate-y-2 border-border/60 opacity-85 shadow-lg",
  "-rotate-3 translate-y-2 border-border/60 opacity-85 shadow-lg",
] as const;

/**
 * The two-column hero from Customize: textured art with three raised icon buttons on the left,
 * an eyebrow, title, body and actions on the right.
 */
export function HeroCard({
  artActions,
  eyebrow,
  title,
  body,
  actions,
}: {
  readonly artActions: readonly [HeroAction, HeroAction, HeroAction];
  readonly eyebrow: ReactNode;
  readonly title: ReactNode;
  readonly body: ReactNode;
  readonly actions?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border/80 bg-card/60 md:grid-cols-12">
      <div className="customize-hero-backdrop relative flex min-h-48 items-center justify-center overflow-hidden p-6 md:col-span-6">
        <div className="flex items-center gap-4">
          {artActions.map((action, index) => (
            <button
              key={action.label}
              aria-label={action.label}
              className={`flex size-14 items-center justify-center rounded-2xl border bg-background/85 p-3 backdrop-blur-sm transition-transform hover:scale-105 hover:opacity-100 ${ART_BUTTON_CLASSES[index]}`}
              type="button"
              onClick={action.onClick}
            >
              {action.icon}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-center gap-3 p-6 md:col-span-6">
        <div className="text-xs font-medium text-muted-foreground">{eyebrow}</div>
        <div className="text-xl font-semibold tracking-tight text-foreground">{title}</div>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
        {actions ? <div className="mt-1 flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
