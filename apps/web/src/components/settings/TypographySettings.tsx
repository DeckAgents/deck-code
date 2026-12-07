import { useState } from "react";
import {
  DEFAULT_UNIFIED_SETTINGS,
  MAX_CODE_FONT_SIZE,
  MAX_INTERFACE_FONT_SIZE,
  MIN_CODE_FONT_SIZE,
  MIN_INTERFACE_FONT_SIZE,
} from "@deckcode/contracts/settings";
import { useGT } from "gt-react";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";
import {
  DEFAULT_CODE_FONT_STACK,
  DEFAULT_SANS_FONT_STACK,
  resolveDefaultFamilyLabel,
} from "../../appearanceFonts";
import { FontFamilyPicker } from "./FontFamilyPicker";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { SettingResetButton, SettingsRow, SettingsSection } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

let fontDefaultFamilies: { readonly sans: string | null; readonly code: string | null } | undefined;

function resolveFontDefaultFamilies() {
  if (fontDefaultFamilies !== undefined) return fontDefaultFamilies;
  const families = {
    sans: resolveDefaultFamilyLabel(DEFAULT_SANS_FONT_STACK) ?? null,
    code: resolveDefaultFamilyLabel(DEFAULT_CODE_FONT_STACK) ?? null,
  };
  if (document.fonts.status === "loaded") fontDefaultFamilies = families;
  return families;
}

function useFontDefaultFamilies() {
  const gt = useGT();
  const settings = useScopedSettings();
  const [defaults] = useState(resolveFontDefaultFamilies);
  const sans = defaults.sans ?? gt("System default");
  return {
    sans,
    code: defaults.code ?? gt("System monospace"),
    interfaceFamily: settings.fontFamilySans.trim() || sans,
  };
}

function InterfaceFontRow() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const defaults = useFontDefaultFamilies();
  return (
    <FontFamilySettingsRow
      {...searchableSetting("interface-font")}
      resetLabel={gt("Reset interface font to default")}
      description={gt("Everything outside code blocks and the terminal.")}
      defaultFamily={defaults.sans}
      defaultValue={DEFAULT_UNIFIED_SETTINGS.fontFamilySans}
      value={settings.fontFamilySans}
      onValueChange={(fontFamilySans) => updateSettings({ fontFamilySans })}
      onReset={() =>
        updateSettings({
          fontFamilySans: DEFAULT_UNIFIED_SETTINGS.fontFamilySans,
          fontSizeInterface: DEFAULT_UNIFIED_SETTINGS.fontSizeInterface,
        })
      }
      size={{
        label: gt("Interface font size"),
        min: MIN_INTERFACE_FONT_SIZE,
        max: MAX_INTERFACE_FONT_SIZE,
        value: settings.fontSizeInterface,
        defaultValue: DEFAULT_UNIFIED_SETTINGS.fontSizeInterface,
        onChange: (fontSizeInterface) => updateSettings({ fontSizeInterface }),
      }}
    />
  );
}

function CodeFontRow({
  title,
  resetLabel,
  description,
}: {
  title?: string;
  resetLabel?: string;
  description?: string;
}) {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const defaults = useFontDefaultFamilies();
  return (
    <FontFamilySettingsRow
      {...searchableSetting("code-font")}
      {...(title !== undefined ? { title } : {})}
      resetLabel={resetLabel ?? gt("Reset code font to default")}
      description={description ?? gt("Code blocks, diffs, and file previews.")}
      defaultFamily={defaults.code}
      defaultValue={DEFAULT_UNIFIED_SETTINGS.fontFamilyCode}
      value={settings.fontFamilyCode}
      onValueChange={(fontFamilyCode) => updateSettings({ fontFamilyCode })}
      onReset={() =>
        updateSettings({
          fontFamilyCode: DEFAULT_UNIFIED_SETTINGS.fontFamilyCode,
          fontSizeCode: DEFAULT_UNIFIED_SETTINGS.fontSizeCode,
        })
      }
      requireMonospace
      size={{
        label: gt("Code font size"),
        min: MIN_CODE_FONT_SIZE,
        max: MAX_CODE_FONT_SIZE,
        value: settings.fontSizeCode,
        defaultValue: DEFAULT_UNIFIED_SETTINGS.fontSizeCode,
        onChange: (fontSizeCode) => updateSettings({ fontSizeCode }),
      }}
    />
  );
}

export function TypographySection() {
  const gt = useGT();
  return (
    <SettingsSection id="typography" title={gt("Typography")}>
      <InterfaceFontRow />
      <CodeFontRow
        title={gt("Monospace font")}
        resetLabel={gt("Reset monospace font to default")}
        description={gt("Code blocks, diffs, file previews, and the terminal.")}
      />
    </SettingsSection>
  );
}

function FontFamilySettingsRow({
  id,
  title,
  resetLabel,
  description,
  defaultFamily,
  defaultValue,
  value,
  onValueChange,
  onReset,
  requireMonospace = false,
  size,
}: {
  id?: string;
  title: string;
  resetLabel: string;
  description: string;
  defaultFamily: string;
  defaultValue: string;
  value: string;
  onValueChange: (value: string) => void;
  onReset: () => void;
  requireMonospace?: boolean;
  size: {
    label: string;
    min: number;
    max: number;
    value: number;
    defaultValue: number;
    onChange: (v: number) => void;
  };
}) {
  const gt = useGT();
  const trimmed = value.trim();
  const resetAction =
    value !== defaultValue || size.value !== size.defaultValue ? (
      <SettingResetButton ariaLabel={resetLabel} onClick={onReset} />
    ) : null;
  const familyControl = (
    <FontFamilyPicker
      ariaLabel={gt("{title} family", { title })}
      defaultFamily={defaultFamily}
      selectedFamily={trimmed}
      requireMonospace={requireMonospace}
      onSelect={onValueChange}
    />
  );
  const control = (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto @min-[32rem]/settings-row:flex-nowrap">
      <div className="min-w-36 flex-1 sm:w-44 sm:flex-none">{familyControl}</div>
      <Select
        value={String(size.value)}
        onValueChange={(next) => {
          if (typeof next !== "string") return;
          const parsed = Number(next);
          if (Number.isInteger(parsed) && parsed >= size.min && parsed <= size.max) {
            size.onChange(parsed);
          }
        }}
      >
        <SelectTrigger size="sm" className="w-22 shrink-0" aria-label={size.label}>
          <SelectValue>{size.value} px</SelectValue>
        </SelectTrigger>
        <SelectPopup align="end" alignItemWithTrigger={false}>
          {Array.from({ length: size.max - size.min + 1 }, (_, index) => size.min + index).map(
            (px) => (
              <SelectItem hideIndicator key={px} value={String(px)}>
                {px} px
              </SelectItem>
            ),
          )}
        </SelectPopup>
      </Select>
    </div>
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
