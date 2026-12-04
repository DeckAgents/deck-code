import { useNavigate } from "@tanstack/react-router";
import { useGT } from "gt-react";

import { cn } from "~/lib/utils";
import {
  ADD_KEY_ACTION_LABEL,
  CHANGE_MODEL_ACTION_LABEL,
  FREE_OPENCODE_DISPLAY_LABEL,
  PROVIDERS_SETTINGS_PATH,
  UNREACHABLE_PROVIDER_SENTENCE,
  formatComposerOneLineModel,
} from "./freeEngine";

export interface FreeEngineModelLineProps {
  readonly driver: string | null | undefined;
  readonly providerLabel: string | null | undefined;
  readonly modelSlug: string | null | undefined;
  readonly modelLabel: string | null | undefined;
  readonly reachable: boolean;
  readonly onChangeModel?: () => void;
  readonly onAddKey?: () => void;
  readonly className?: string;
}

/**
 * One-line composer model summary: displays "Free (OpenCode)" or "<Provider> / <Model>" with a
 * single Change action. When no provider is reachable, renders one plain sentence plus "Add a key".
 */
export function FreeEngineModelLine(props: FreeEngineModelLineProps) {
  const gt = useGT();
  const navigate = useNavigate();

  if (!props.reachable) {
    return (
      <UnreachableProviderNotice
        onAddKey={
          props.onAddKey ??
          (() => {
            void navigate({ to: PROVIDERS_SETTINGS_PATH });
          })
        }
        {...(props.className ? { className: props.className } : {})}
      />
    );
  }

  const display = formatComposerOneLineModel({
    driver: props.driver,
    providerLabel: props.providerLabel,
    modelSlug: props.modelSlug,
    modelLabel: props.modelLabel,
    reachable: true,
  });

  const label = display.isFreeOpenCode
    ? gt(FREE_OPENCODE_DISPLAY_LABEL)
    : (display.label ?? gt("Default model"));

  return (
    <div
      data-free-engine-model-line
      className={cn(
        "flex min-w-0 items-center gap-2 text-xs text-muted-foreground",
        props.className,
      )}
    >
      <span className="min-w-0 truncate text-foreground">{label}</span>
      {props.onChangeModel ? (
        <button
          type="button"
          onClick={props.onChangeModel}
          className="shrink-0 cursor-pointer rounded-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          {gt(CHANGE_MODEL_ACTION_LABEL)}
        </button>
      ) : null}
    </div>
  );
}

export interface UnreachableProviderNoticeProps {
  readonly onAddKey?: () => void;
  readonly className?: string;
}

/**
 * Failure-path notice when no provider is reachable: one calm sentence plus an "Add a key" action
 * that opens Settings > Providers. Never disables the composer input.
 */
export function UnreachableProviderNotice(props: UnreachableProviderNoticeProps) {
  const gt = useGT();
  const navigate = useNavigate();
  const handleAddKey =
    props.onAddKey ??
    (() => {
      void navigate({ to: PROVIDERS_SETTINGS_PATH });
    });

  return (
    <div
      role="status"
      data-free-engine-unreachable="true"
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground",
        props.className,
      )}
    >
      <span>{gt(UNREACHABLE_PROVIDER_SENTENCE)}</span>
      <button
        type="button"
        onClick={handleAddKey}
        className="shrink-0 cursor-pointer rounded-sm font-medium text-foreground underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        {gt(ADD_KEY_ACTION_LABEL)}
      </button>
    </div>
  );
}
