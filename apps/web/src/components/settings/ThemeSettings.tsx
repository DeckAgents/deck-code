import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useGT } from "gt-react";
import { cn } from "../../lib/utils";
import { type ThemeAppearance } from "../../themePalette";
import { stackedThreadToast, toastManager } from "../ui/toast";
import {
  STANDARD_THEME_CARDS,
  ThemePreviewCircle,
  previewColorsOf,
  type ThemeMode,
} from "./ThemePreviewCircles";

export function ThemeLibrary({
  appearanceMode,
  setAppearanceMode,
  resolvedTheme,
}: {
  appearanceMode: ThemeMode;
  setAppearanceMode: (mode: ThemeMode) => boolean;
  resolvedTheme: ThemeAppearance;
}) {
  const gt = useGT();

  const notifyThemeSaveFailure = () => {
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: gt("Couldn’t save theme selection"),
        description: gt("Try again."),
      }),
    );
  };

  const setMode = (mode: ThemeMode) => {
    if (!setAppearanceMode(mode)) notifyThemeSaveFailure();
  };

  const standardCard = STANDARD_THEME_CARDS[0]!;
  const lightPreview = previewColorsOf(standardCard, "light")!;
  const darkPreview = previewColorsOf(standardCard, "dark")!;

  const cards: ReadonlyArray<{
    readonly mode: ThemeAppearance;
    readonly label: string;
    readonly colors: typeof lightPreview;
  }> = [
    { mode: "light", label: gt("Deck Code Light"), colors: lightPreview },
    { mode: "dark", label: gt("Deck Code Dark"), colors: darkPreview },
  ];

  return (
    <div className="space-y-4">
      <div
        aria-label={gt("Appearance mode")}
        className="grid w-full grid-cols-3 gap-3"
        role="group"
      >
        {(["system", "light", "dark"] as const).map((mode) => {
          const isActive = appearanceMode === mode;
          const Icon = mode === "system" ? MonitorIcon : mode === "light" ? SunIcon : MoonIcon;
          return (
            <button
              aria-label={
                mode === "system"
                  ? gt("Follow the system appearance")
                  : mode === "light"
                    ? gt("Use light mode")
                    : gt("Use dark mode")
              }
              aria-pressed={isActive}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border p-3 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-7 focus-visible:outline-foreground/60",
                isActive
                  ? "border-transparent bg-accent/30 ring-2 ring-inset ring-ring"
                  : "border-border/70 bg-card/60 hover:bg-accent/10",
              )}
              key={mode}
              onClick={() => setMode(mode)}
              type="button"
            >
              <Icon
                aria-hidden
                className={cn("size-4", isActive ? "text-foreground" : "text-muted-foreground")}
              />
              <span
                className={cn(
                  "flex items-center justify-center text-xs font-medium",
                  isActive ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {mode === "system" ? gt("System") : mode === "light" ? gt("Light") : gt("Dark")}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
        {cards.map((card) => {
          const isActive = resolvedTheme === card.mode;
          return (
            <button
              aria-pressed={isActive}
              className={cn(
                "flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-border/70 bg-card/60 p-3 text-left transition-colors hover:bg-accent/10",
                isActive && "bg-accent/30 ring-2 ring-inset ring-ring",
              )}
              data-theme-library-card={`deck-code-${card.mode}`}
              key={card.mode}
              onClick={() => setMode(card.mode)}
              type="button"
            >
              <ThemePreviewCircle className="size-10" colors={card.colors} mode={card.mode} />
              <span className="min-w-0 truncate text-sm font-medium text-foreground">
                {card.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
