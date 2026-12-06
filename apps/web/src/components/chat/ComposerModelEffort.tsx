import {
  buildTraitsTriggerDisplay,
  getDescriptorStringValue,
  isReasoningControl,
  selectableProviderOptionChoices,
} from "@deckcode/client-runtime/model-traits";
import type { ProviderOptionDescriptor, RuntimeMode } from "@deckcode/contracts";
import type { EffortDisplay } from "@deckcode/contracts/settings";
import { getProviderOptionCurrentLabel } from "@deckcode/shared/model";
import { msg, useGT } from "gt-react";
import { ChevronUpIcon, EllipsisIcon, WorkflowIcon } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { m, type MessageResolver } from "~/i18n/messages";
import { cn } from "~/lib/utils";
import {
  FreeEngineModelLine,
  UnreachableProviderNotice,
  formatComposerOneLineModel,
  type ComposerOneLineModelDisplay,
} from "~/chat-side/free-engine";
import {
  Menu,
  MenuGroupLabel,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRadioItemIndicator,
  MenuSeparator,
  MenuTrigger,
} from "../ui/menu";
import type { ComposerControlSize } from "./ComposerControl";
import { ComposerPermissionsSection, type RuntimeModeOption } from "./ComposerFooterControls";
import { composerFloatingLayerProps, focusCheckedPermission } from "./composerEventScope";
import { EffortGlyph, FastBolt, resolveEffortGlyph } from "./EffortGlyph";
import {
  getTraitsSectionVisibility,
  type TraitsSelectionInput,
  useTraitsSelection,
} from "./TraitsPicker";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

type SelectDescriptor = Extract<ProviderOptionDescriptor, { type: "select" }>;
type BooleanDescriptor = Extract<ProviderOptionDescriptor, { type: "boolean" }>;

/** Service tiers, Claude's Fast mode, and Ultracode sit apart from the reasoning control. */
function splitSpeed(
  selects: ReadonlyArray<SelectDescriptor>,
  toggles: ReadonlyArray<BooleanDescriptor>,
) {
  const speedSelect = selects.find((descriptor) => descriptor.id === "serviceTier") ?? null;
  const fastToggle = toggles.find((descriptor) => descriptor.id === "fastMode") ?? null;
  const ultracodeToggle = toggles.find((descriptor) => descriptor.id === "ultracode") ?? null;
  return {
    speedSelect,
    fastToggle,
    ultracodeToggle,
    columnSelects: selects.filter((descriptor) => descriptor !== speedSelect),
    columnToggles: toggles.filter(
      (descriptor) => descriptor !== fastToggle && descriptor !== ultracodeToggle,
    ),
  };
}

type ColumnControl =
  | { kind: "select"; descriptor: SelectDescriptor }
  | { kind: "boolean"; descriptor: BooleanDescriptor };

/**
 * The reasoning control the footer turns into a slider, plus every other option the model offers.
 * Ultracode changes the workflow rather than the effort, so it sits with those other options.
 */
function columnControls(
  selects: ReadonlyArray<SelectDescriptor>,
  toggles: ReadonlyArray<BooleanDescriptor>,
) {
  const { columnSelects, columnToggles, ultracodeToggle } = splitSpeed(selects, toggles);
  const controls: ReadonlyArray<ColumnControl> = [
    ...columnSelects.map((descriptor) => ({ kind: "select" as const, descriptor })),
    ...columnToggles.map((descriptor) => ({ kind: "boolean" as const, descriptor })),
    ...(ultracodeToggle ? [{ kind: "boolean" as const, descriptor: ultracodeToggle }] : []),
  ];
  const effort = controls.find((control) => isReasoningControl(control.descriptor)) ?? null;
  return { effort, others: controls.filter((control) => control !== effort) };
}

/**
 * What the model trigger shows after the model name: the effort word (or bars, per the
 * Appearance setting), a bolt for Fast, a workflow icon for Ultracode, and other traits such as a
 * context window.
 */
export function describeComposerEffort(
  traits: TraitsSelectionInput | null,
  effortDisplay: EffortDisplay,
  size: ComposerControlSize,
  resolve: MessageResolver = m,
): { suffix: ReactNode; detail: string | null } {
  if (!traits) return { suffix: null, detail: null };
  const visibility = getTraitsSectionVisibility({ ...traits, resolve });
  if (!visibility.hasAnyControls) return { suffix: null, detail: null };
  const modelSelection =
    traits.instanceId && traits.model
      ? { instanceId: traits.instanceId, model: traits.model, options: traits.modelOptions ?? [] }
      : null;
  const primary = visibility.primarySelectDescriptor;
  const display = buildTraitsTriggerDisplay(
    {
      descriptors: visibility.descriptors,
      primarySelectDescriptorId: primary?.id ?? null,
      ultrathinkPromptControlled: visibility.ultrathinkPromptControlled,
      modelSelection,
      reportedModelSelection: traits.reportedModelSelection,
    },
    resolve,
  );
  // The same reasoning control the column lists, wherever the agent put it among its options.
  const reasoning =
    columnControls(visibility.selectDescriptors, visibility.booleanDescriptors).effort
      ?.descriptor ?? null;
  const ultrathink = visibility.ultrathinkPromptControlled && reasoning === primary;
  const glyph =
    reasoning?.type === "select"
      ? resolveEffortGlyph(
          reasoning,
          ultrathink
            ? "ultrathink"
            : getDescriptorStringValue(reasoning, modelSelection, traits.reportedModelSelection),
        )
      : null;
  // Workflow levels such as Ultracode always show their name; the setting names every level.
  const word = glyph
    ? (glyph.special ?? (effortDisplay === "label" ? glyph.label : null))
    : !reasoning
      ? null
      : reasoning.type === "boolean"
        ? reasoning.currentValue === true
          ? resolve(msg("{option} On", { option: reasoning.label }))
          : resolve(msg("{option} Off", { option: reasoning.label }))
        : ultrathink
          ? "Ultrathink"
          : (getProviderOptionCurrentLabel(
              reasoning,
              modelSelection,
              traits.reportedModelSelection,
            ) ?? (reasoning.id === "thinking" ? reasoning.label : null));
  const fast = display.speedLabel === "Fast" || display.speedLabel === "Ultrafast";
  // Agent options such as modes live in the picker; the trigger adds only the context window.
  const contextWindow =
    visibility.contextWindowDescriptor &&
    getProviderOptionCurrentLabel(
      visibility.contextWindowDescriptor,
      modelSelection,
      traits.reportedModelSelection,
    );
  if (!word && !glyph && !fast && !display.ultracode && !contextWindow)
    return { suffix: null, detail: display.label };
  return {
    detail: display.label,
    suffix: (
      <span
        className={cn(
          "flex shrink-0 items-center gap-1.5 text-muted-foreground group-hover/model-trigger:text-foreground group-data-pressed/model-trigger:text-foreground group-data-popup-open/model-trigger:text-foreground",
          // A word space after the model name: the regular trigger's gap is wider than one.
          size === "sm" && "-ms-0.5",
        )}
      >
        {word ? (
          <span data-composer-control-label className="max-w-24 truncate">
            {word}
          </span>
        ) : glyph ? (
          <EffortGlyph count={glyph.count} filled={glyph.filled} size={size} />
        ) : null}
        {fast ? <FastBolt ultra={display.speedLabel === "Ultrafast"} /> : null}
        {display.ultracode ? (
          <WorkflowIcon aria-hidden="true" data-composer-control-icon className="size-3" />
        ) : null}
        {contextWindow ? (
          <span
            // A label, so icon-only footers drop it; compacted rows drop it before the model.
            data-composer-control-label
            data-composer-secondary-trait
            className="max-w-24 truncate text-xs"
          >
            {contextWindow}
          </span>
        ) : null}
      </span>
    ),
  };
}

function focusCheckedMenuItem(trigger: HTMLElement | null) {
  const popupId = trigger?.getAttribute("aria-controls");
  const popup = popupId ? document.getElementById(popupId) : null;
  const checked = popup?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]');
  checked?.focus({ preventScroll: true });
  checked?.scrollIntoView({ block: "nearest" });
}

/** Everything else the model offers, kept one click away without crowding the footer. */
function OptionsMenu(props: { traits: TraitsSelectionInput }) {
  const gt = useGT();
  const traits = useTraitsSelection(props.traits);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { others } = columnControls(traits.selectDescriptors, traits.booleanDescriptors);
  if (traits.modelIsUnavailable || others.length === 0) return null;
  return (
    <Menu
      onOpenChangeComplete={(open) => {
        if (open) focusCheckedMenuItem(triggerRef.current);
      }}
    >
      <MenuTrigger
        render={
          <button
            ref={triggerRef}
            type="button"
            aria-label={gt("Model options")}
            className="flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-foreground/[0.09] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-popup-open:bg-foreground/[0.09] data-popup-open:text-foreground"
          />
        }
      >
        <EllipsisIcon aria-hidden="true" className="size-3.5" />
      </MenuTrigger>
      <MenuPopup side="top" align="end" className="max-h-80 w-64" {...composerFloatingLayerProps}>
        {others.map((control, index) => (
          <div key={control.descriptor.id}>
            {index > 0 ? <MenuSeparator /> : null}
            <MenuGroupLabel>{control.descriptor.label}</MenuGroupLabel>
            {control.kind === "select" ? (
              <MenuRadioGroup
                value={traits.selectValue(control.descriptor)}
                onValueChange={(value: string) => {
                  if (value !== traits.selectValue(control.descriptor)) {
                    traits.changeSelect(control.descriptor, value);
                  }
                }}
              >
                {selectableProviderOptionChoices(control.descriptor).map((choice) => (
                  <MenuRadioItem key={choice.id} value={choice.id} closeOnClick>
                    <span className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 truncate">{choice.label}</span>
                      {choice.isDefault ? (
                        <span className="text-muted-foreground/70 text-xs">
                          {gt("Default", { $context: "marks the default option" })}
                        </span>
                      ) : null}
                      <MenuRadioItemIndicator />
                    </span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            ) : (
              <MenuRadioGroup
                value={String(control.descriptor.currentValue === true)}
                onValueChange={(value: string) => {
                  traits.changeBoolean(control.descriptor.id, value === "true");
                }}
              >
                {([true, false] as const).map((value) => (
                  <MenuRadioItem key={String(value)} value={String(value)} closeOnClick>
                    <span className="flex items-center gap-3">
                      <span className="flex-1">
                        {value
                          ? gt("On", { $context: "option state" })
                          : gt("Off", { $context: "option state" })}
                      </span>
                      <MenuRadioItemIndicator />
                    </span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            )}
          </div>
        ))}
      </MenuPopup>
    </Menu>
  );
}

/** Speed, the model's other options, and permissions; reasoning is chosen per model row. */
function FooterTrailing(props: { trailing: ReactNode }) {
  return <div className="flex items-center justify-end gap-1">{props.trailing}</div>;
}

const FOOTER_SEGMENT =
  "flex h-6 cursor-pointer items-center justify-center gap-1 px-2 text-muted-foreground text-xs outline-none first:rounded-l-md last:rounded-r-md hover:text-foreground data-checked:bg-input/72 data-checked:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

function SpeedSegment(props: {
  checked: boolean;
  label: string;
  /** The untranslated speed name that picks the bolt, when `label` is translated. */
  speed?: string;
  description?: string | undefined;
  onPick: () => void;
}) {
  const speed = props.speed ?? props.label;
  const buttonProps = {
    type: "button",
    role: "radio",
    "aria-checked": props.checked,
    "data-checked": props.checked || undefined,
    className: FOOTER_SEGMENT,
    onClick: props.onPick,
  } as const;
  const content = (
    <>
      {speed === "Fast" || speed === "Ultrafast" ? (
        <FastBolt ultra={speed === "Ultrafast"} />
      ) : null}
      {props.label}
    </>
  );
  if (!props.description) return <button {...buttonProps}>{content}</button>;
  return (
    <SharedTooltipTrigger render={<button {...buttonProps} />} label={props.description}>
      {content}
    </SharedTooltipTrigger>
  );
}

function SpeedControl(props: { traits: TraitsSelectionInput }) {
  const gt = useGT();
  const traits = useTraitsSelection(props.traits);
  const { speedSelect, fastToggle } = splitSpeed(
    traits.selectDescriptors,
    traits.booleanDescriptors,
  );
  if (traits.modelIsUnavailable) return null;
  // A boolean Fast mode is one small toggle, not a two-way choice the user rarely looks at.
  if (fastToggle) {
    const checked = fastToggle.currentValue === true;
    return (
      <button
        type="button"
        aria-pressed={checked}
        data-checked={checked || undefined}
        className="flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-muted-foreground text-xs outline-none hover:bg-foreground/[0.06] hover:text-foreground data-checked:bg-input/72 data-checked:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        onClick={() => traits.changeBoolean(fastToggle.id, !checked)}
      >
        <FastBolt ultra={false} />
        {gt("Fast", { $context: "response speed" })}
      </button>
    );
  }
  if (!speedSelect) return null;
  return (
    <div
      role="radiogroup"
      aria-label={speedSelect.label}
      className="flex rounded-lg bg-input/40 p-0.5"
    >
      {selectableProviderOptionChoices(speedSelect).map((option) => (
        <SpeedSegment
          key={option.id}
          checked={option.id === traits.selectValue(speedSelect)}
          label={option.label}
          description={option.description}
          onPick={() => traits.changeSelect(speedSelect, option.id)}
        />
      ))}
    </div>
  );
}

/** Permissions change rarely, so the footer names the mode and nests the choice in a menu. */
function PermissionsMenu(props: {
  runtimeMode: RuntimeMode;
  options: ReadonlyArray<RuntimeModeOption>;
  onChange: (mode: RuntimeMode) => void;
}) {
  const gt = useGT();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const current = props.options.find((option) => option.mode === props.runtimeMode);
  if (!current) return null;
  const CurrentIcon = current.icon;
  return (
    <Menu
      onOpenChangeComplete={(open) => {
        if (open) focusCheckedPermission(triggerRef.current);
      }}
    >
      <MenuTrigger
        render={
          <button
            ref={triggerRef}
            type="button"
            data-composer-permissions-trigger
            aria-label={gt("Permissions: {mode}", { mode: current.label })}
            className="flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-muted-foreground text-xs outline-none hover:bg-foreground/[0.09] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-popup-open:bg-foreground/[0.09] data-popup-open:text-foreground"
          />
        }
      >
        <CurrentIcon aria-hidden="true" className="size-3.5" />
        {current.label}
        <ChevronUpIcon aria-hidden="true" className="size-3" />
      </MenuTrigger>
      <MenuPopup side="top" align="end" {...composerFloatingLayerProps}>
        <ComposerPermissionsSection
          runtimeMode={props.runtimeMode}
          runtimeModeOptions={props.options}
          onRuntimeModeChange={props.onChange}
        />
      </MenuPopup>
    </Menu>
  );
}

export { FreeEngineModelLine, UnreachableProviderNotice, formatComposerOneLineModel };

/** Describes the one-line composer picker label ("Free (OpenCode)" or "<Provider> / <Model>"). */
export function describeComposerModelLine(input: {
  readonly driver: string | null | undefined;
  readonly providerLabel: string | null | undefined;
  readonly modelSlug: string | null | undefined;
  readonly modelLabel: string | null | undefined;
  readonly reachable: boolean;
}): ComposerOneLineModelDisplay {
  return formatComposerOneLineModel(input);
}

/** The model picker's footer: speed, the model's other options, and permissions. */
export function ComposerPickerFooter(props: {
  traits: TraitsSelectionInput | null;
  runtimeMode: RuntimeMode;
  runtimeModeOptions: ReadonlyArray<RuntimeModeOption>;
  onRuntimeModeChange: (mode: RuntimeMode) => void;
  /** Notebooks have no engine approvals, so the footer drops the permissions control. */
  showPermissions?: boolean;
  /** Shows one plain sentence plus an "Add a key" action when no provider is reachable. */
  providerUnreachable?: boolean;
  onAddKey?: () => void;
}) {
  if (props.providerUnreachable) {
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-border/70 bg-muted/40 px-3 py-2">
        <UnreachableProviderNotice {...(props.onAddKey ? { onAddKey: props.onAddKey } : {})} />
      </div>
    );
  }
  const trailing = (
    <>
      {props.traits ? <SpeedControl traits={props.traits} /> : null}
      {props.traits ? <OptionsMenu traits={props.traits} /> : null}
      {props.showPermissions === false ? null : (
        <PermissionsMenu
          runtimeMode={props.runtimeMode}
          options={props.runtimeModeOptions}
          onChange={props.onRuntimeModeChange}
        />
      )}
    </>
  );
  return (
    <div className="border-t border-border/70 bg-muted/40 px-3 py-2.5">
      <FooterTrailing trailing={trailing} />
    </div>
  );
}
