import { type ProviderDriverKind, type ProviderInstanceId } from "@deckcode/contracts";
import { T, useGT } from "gt-react";
import { memo, useEffect, useRef, useState } from "react";
import { CheckIcon } from "lucide-react";
import { getDisplayModelName } from "./providerIconUtils";
import { ModelEffortMenu, type ModelEffortInfo } from "./ModelEffortMenu";
import { ComboboxItem } from "../ui/combobox";
import { Badge } from "../ui/badge";
import { cn } from "~/lib/utils";
import { modelPickerModelKey } from "./modelPickerKeys";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

/** Hovering a row shows its reasoning flyout; leaving it keeps the flyout long enough to reach. */
const EFFORT_OPEN_DELAY_MS = 140;
const EFFORT_CLOSE_DELAY_MS = 220;

export const ModelListRow = memo(function ModelListRow(props: {
  index: number;
  slug: string;
  name: string;
  subProvider?: string | undefined;
  instanceId: ProviderInstanceId;
  driverKind: ProviderDriverKind;
  providerDisplayName: string;
  providerAccentColor?: string | undefined;
  acpRegistryAgentId?: string | undefined;
  acpRegistryIconUrl?: string | undefined;
  isFavorite: boolean;
  /** In Favorites every row is starred, so the star shows only on hover. */
  favoriteStarOnHover?: boolean;
  isSelected: boolean;
  /** Marks this instance apart from another of the same provider. */
  showInstanceBadge: boolean;
  showNewBadge?: boolean;
  unavailable?: boolean;
  jumpLabel?: string | null;
  disabledReason?: string | null;
  /** The model's reasoning levels, shown in a flyout beside the row. */
  effort?: ModelEffortInfo | undefined;
  onEffortChange?: ((value: string) => void) | undefined;
  onToggleFavorite: (instanceId: ProviderInstanceId, slug: string) => void;
}) {
  const gt = useGT();
  const [effortOpen, setEffortOpen] = useState(false);
  const effortOpenTimer = useRef<number | null>(null);
  const effortCloseTimer = useRef<number | null>(null);
  const model = {
    slug: props.slug,
    name: props.name,
    subProvider: props.subProvider,
  };
  // A blocked row must not offer a level the selection would refuse.
  const effort = props.disabledReason ? undefined : props.effort;
  const onEffortChange = props.disabledReason ? undefined : props.onEffortChange;
  const activeEffortLabel = effort
    ? (effort.steps.find((step) => step.id === effort.value)?.label ?? null)
    : null;

  const clearEffortTimers = () => {
    if (effortOpenTimer.current !== null) window.clearTimeout(effortOpenTimer.current);
    if (effortCloseTimer.current !== null) window.clearTimeout(effortCloseTimer.current);
    effortOpenTimer.current = null;
    effortCloseTimer.current = null;
  };

  // The row can unmount while a hover timer is pending (a search or scroll recycles it).
  // oxlint-disable-next-line deckcode/no-unreasoned-state-sync -- clears hover timers on unmount; it sets no state itself
  useEffect(() => {
    return () => {
      if (effortOpenTimer.current !== null) window.clearTimeout(effortOpenTimer.current);
      if (effortCloseTimer.current !== null) window.clearTimeout(effortCloseTimer.current);
    };
  }, []);

  const openEffortSoon = () => {
    clearEffortTimers();
    effortOpenTimer.current = window.setTimeout(() => {
      effortOpenTimer.current = null;
      setEffortOpen(true);
    }, EFFORT_OPEN_DELAY_MS);
  };

  const closeEffortSoon = () => {
    clearEffortTimers();
    effortCloseTimer.current = window.setTimeout(() => {
      effortCloseTimer.current = null;
      setEffortOpen(false);
    }, EFFORT_CLOSE_DELAY_MS);
  };

  const row = (
    <ComboboxItem
      hideIndicator
      selectedFill={false}
      index={props.index}
      value={modelPickerModelKey(props.instanceId, props.slug)}
      disabled={Boolean(props.disabledReason)}
      onPointerEnter={() => {
        if (effort && onEffortChange) openEffortSoon();
      }}
      onPointerLeave={() => {
        if (effort && onEffortChange) closeEffortSoon();
      }}
      className={cn(
        "group relative min-h-8 sm:min-h-8 w-full !min-w-0 max-w-full cursor-pointer gap-2.5 rounded-lg px-2.5 py-1.5 transition-colors",
        "hover:bg-foreground/[0.06] data-highlighted:bg-foreground/[0.06]",
        props.disabledReason &&
          "data-disabled:pointer-events-auto data-disabled:cursor-not-allowed",
      )}
    >
      <ProviderInstanceIcon
        driverKind={props.driverKind}
        displayName={props.providerDisplayName}
        accentColor={props.providerAccentColor}
        acpRegistryAgentId={props.acpRegistryAgentId}
        acpRegistryIconUrl={props.acpRegistryIconUrl}
        showBadge={props.showInstanceBadge}
        className="size-4 shrink-0"
        iconClassName="size-4"
        indicatorBackground="var(--popover)"
        badgeClassName="right-[-0.125rem] bottom-[-0.125rem] h-3 min-w-3 px-0.5 text-5xs"
      />
      <div className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <span
          className={cn(
            "min-w-0 truncate text-[13.5px] leading-snug",
            props.isSelected
              ? "font-medium text-foreground"
              : "font-normal text-foreground/80 group-hover:text-foreground group-data-highlighted:text-foreground",
          )}
          onPointerEnter={(event) => {
            const name = event.currentTarget;
            name.title = name.scrollWidth > name.clientWidth ? getDisplayModelName(model) : "";
          }}
        >
          {getDisplayModelName(model)}
          <span className="sr-only">, {props.providerDisplayName}</span>
        </span>
        {activeEffortLabel ? (
          <span className="shrink-0 text-[13px] font-normal leading-snug text-muted-foreground">
            {activeEffortLabel}
          </span>
        ) : null}
        {props.showNewBadge ? (
          <span
            className="inline-flex shrink-0 items-center rounded-full bg-foreground/[0.07] px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground"
            aria-label={gt("New model")}
          >
            {gt("New", { $context: "badge on a newly added model" })}
          </span>
        ) : null}
        {props.unavailable ? (
          <Badge variant="outline" size="sm">
            <T context="badge on a model that cannot be selected">Unavailable</T>
          </Badge>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center">
        {effort && onEffortChange ? (
          <ModelEffortMenu
            modelName={getDisplayModelName(model)}
            effort={effort}
            open={effortOpen}
            onOpenChange={(open) => {
              clearEffortTimers();
              setEffortOpen(open);
            }}
            onPointerEnterPopup={clearEffortTimers}
            onPointerLeavePopup={closeEffortSoon}
            selected={props.isSelected}
            onSelect={onEffortChange}
          />
        ) : props.isSelected ? (
          <span className="flex size-5 shrink-0 items-center justify-center text-foreground/90">
            <CheckIcon className="size-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </div>
    </ComboboxItem>
  );

  if (!props.disabledReason) {
    return row;
  }

  return (
    <SharedTooltipTrigger render={row} label={props.disabledReason} side="left" align="center" />
  );
});
