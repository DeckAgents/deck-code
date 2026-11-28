import {
  DEFAULT_UNIFIED_SETTINGS,
  MAX_CODE_FONT_SIZE,
  MAX_INTERFACE_FONT_SIZE,
  MAX_PROMPT_FONT_SIZE,
  MIN_CODE_FONT_SIZE,
  MIN_INTERFACE_FONT_SIZE,
  MIN_PROMPT_FONT_SIZE,
} from "@deckcode/contracts/settings";
import { useGT } from "gt-react";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";
import { isMacPlatform } from "../../lib/utils";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { SettingResetButton, SettingsRow, SettingsSection } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

function FontSizeSettingsRow({
  id,
  title,
  resetLabel,
  description,
  min,
  max,
  value,
  defaultValue,
  onChange,
}: {
  id?: string;
  title: string;
  resetLabel: string;
  description: string;
  min: number;
  max: number;
  value: number;
  defaultValue: number;
  onChange: (value: number) => void;
}) {
  const resetAction =
    value !== defaultValue ? (
      <SettingResetButton ariaLabel={resetLabel} onClick={() => onChange(defaultValue)} />
    ) : null;

  const control = (
    <Select
      value={String(value)}
      onValueChange={(next) => {
        if (typeof next !== "string") return;
        const parsed = Number(next);
        if (Number.isInteger(parsed) && parsed >= min && parsed <= max) {
          onChange(parsed);
        }
      }}
    >
      <SelectTrigger size="sm" className="w-22 shrink-0" aria-label={title}>
        <SelectValue>{value} px</SelectValue>
      </SelectTrigger>
      <SelectPopup align="end" alignItemWithTrigger={false}>
        {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((px) => (
          <SelectItem hideIndicator key={px} value={String(px)}>
            {px} px
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );

  return (
    <SettingsRow
      {...(id !== undefined ? { id } : {})}
      title={title}
      description={description}
      resetAction={resetAction}
      control={control}
    />
  );
}

function FontSmoothingRow() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  if (!isMacPlatform(navigator.platform)) return null;
  return (
    <SettingsRow
      {...searchableSetting("font-smoothing")}
      description={gt("Use thinner grayscale text smoothing instead of the macOS default.")}
      resetAction={
        settings.fontSmoothing !== DEFAULT_UNIFIED_SETTINGS.fontSmoothing ? (
          <SettingResetButton
            ariaLabel={gt("Reset font smoothing to default")}
            onClick={() =>
              updateSettings({ fontSmoothing: DEFAULT_UNIFIED_SETTINGS.fontSmoothing })
            }
          />
        ) : null
      }
      control={
        <Switch
          checked={settings.fontSmoothing}
          onCheckedChange={(checked) => updateSettings({ fontSmoothing: Boolean(checked) })}
          aria-label={gt("Font smoothing")}
        />
      }
    />
  );
}

function WordWrapRow() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  return (
    <SettingsRow
      {...searchableSetting("word-wrap")}
      description={gt("Wrap long lines in code blocks, diffs, and file previews by default.")}
      resetAction={
        settings.wordWrap !== DEFAULT_UNIFIED_SETTINGS.wordWrap ? (
          <SettingResetButton
            ariaLabel={gt("Reset word wrapping to default")}
            onClick={() => updateSettings({ wordWrap: DEFAULT_UNIFIED_SETTINGS.wordWrap })}
          />
        ) : null
      }
      control={
        <Switch
          checked={settings.wordWrap}
          onCheckedChange={(checked) => updateSettings({ wordWrap: Boolean(checked) })}
          aria-label={gt("Wrap code, diffs, and file previews by default")}
        />
      }
    />
  );
}

export function TypographySection() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();

  return (
    <SettingsSection id="typography" title={gt("Typography")}>
      <FontSizeSettingsRow
        {...searchableSetting("interface-font")}
        resetLabel={gt("Reset interface font size to default")}
        description={gt("Everything outside code blocks and the terminal.")}
        min={MIN_INTERFACE_FONT_SIZE}
        max={MAX_INTERFACE_FONT_SIZE}
        value={settings.fontSizeInterface}
        defaultValue={DEFAULT_UNIFIED_SETTINGS.fontSizeInterface}
        onChange={(fontSizeInterface) => updateSettings({ fontSizeInterface })}
      />
      <FontSizeSettingsRow
        {...searchableSetting("prompt-font")}
        resetLabel={gt("Reset prompt font size to default")}
        description={gt("Only the box you write prompts in.")}
        min={MIN_PROMPT_FONT_SIZE}
        max={MAX_PROMPT_FONT_SIZE}
        value={settings.fontSizePrompt}
        defaultValue={DEFAULT_UNIFIED_SETTINGS.fontSizePrompt}
        onChange={(fontSizePrompt) => updateSettings({ fontSizePrompt })}
      />
      <FontSizeSettingsRow
        {...searchableSetting("code-font")}
        resetLabel={gt("Reset code font size to default")}
        description={gt("Code blocks, diffs, and file previews.")}
        min={MIN_CODE_FONT_SIZE}
        max={MAX_CODE_FONT_SIZE}
        value={settings.fontSizeCode}
        defaultValue={DEFAULT_UNIFIED_SETTINGS.fontSizeCode}
        onChange={(fontSizeCode) => updateSettings({ fontSizeCode })}
      />
      <WordWrapRow />
      <FontSmoothingRow />
    </SettingsSection>
  );
}
