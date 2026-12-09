import { useEffect, useId, type KeyboardEvent } from "react";
import Check from "lucide-react/dist/esm/icons/check";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import Flower2 from "lucide-react/dist/esm/icons/flower-2";
import Monitor from "lucide-react/dist/esm/icons/monitor";
import Moon from "lucide-react/dist/esm/icons/moon";
import Orbit from "lucide-react/dist/esm/icons/orbit";
import Sun from "lucide-react/dist/esm/icons/sun";
import Sunset from "lucide-react/dist/esm/icons/sunset";
import Terminal from "lucide-react/dist/esm/icons/terminal";
import type { AppSettings, ThemePreference } from "@/types";
import { useUiTranslation } from "@/i18n/uiLanguage";
import { useMenuController } from "@app/hooks/useMenuController";
import { MenuTrigger, PopoverMenuItem, PopoverSurface } from "@/features/design-system/components/popover/PopoverPrimitives";
import { SettingsSection } from "@/features/design-system/components/settings/SettingsPrimitives";
import { THEME_PALETTES, useThemePalette } from "@/features/layout/hooks/useThemePalette";
import { SettingsCodexImport } from "./SettingsCodexImport";
import { SettingsColorControls } from "./SettingsColorControls";
import { SettingsChatArt } from "./SettingsChatArt";

type Props = { appSettings: AppSettings; onUpdateAppSettings: (next: AppSettings, syncCodexConfig?: boolean) => Promise<void> };

const THEMES = {
  system: { label: "System", icon: Monitor },
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
  dim: { label: "Dim", icon: Sunset },
  sakura: { label: "Sakura", icon: Flower2 },
  orbit: { label: "Orbit", icon: Orbit },
  terminal: { label: "Terminal theme", icon: Terminal },
} as const;
const STANDARD = ["system", "light", "dark", "dim"] as const;
const MONITOR = ["sakura", "orbit", "terminal"] as const;

export function SettingsAppearanceSection({ appSettings, onUpdateAppSettings }: Props) {
  const t = useUiTranslation();
  const menu = useMenuController({ closeOnEscape: false });
  const labelId = useId();
  const popupId = useId();
  const activeTheme = THEMES[appSettings.theme];
  const systemPalette = useThemePalette("system");
  useEffect(() => {
    if (menu.isOpen) menu.containerRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
  }, [menu.isOpen, menu.containerRef]);

  function badge(theme: ThemePreference) {
    const Icon = THEMES[theme].icon;
    const palette = theme === "system" ? systemPalette : THEME_PALETTES[theme];
    return <span aria-hidden className="settings-theme-badge"
      style={{ backgroundColor: palette.background, color: palette.accent }}><Icon size={15} /></span>;
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!menu.isOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      menu.close();
      menu.containerRef.current?.querySelector("button")?.focus();
    }
    if (event.key === "Tab") menu.close();
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : event.key === "ArrowDown" ? (index + 1) % items.length
      : index <= 0 ? items.length - 1 : index - 1;
    items[next]?.focus();
  }

  function option(theme: ThemePreference) {
    const selected = appSettings.theme === theme;
    return <PopoverMenuItem key={theme} role="menuitemradio" aria-checked={selected} tabIndex={-1}
      active={selected} className="settings-theme-item" onClick={() => {
        menu.close();
        menu.containerRef.current?.querySelector("button")?.focus();
        if (selected) return;
        void onUpdateAppSettings({ ...appSettings, theme, appearanceColors: {} }, false);
      }}>
      {badge(theme)}
      <span>{t(THEMES[theme].label)}</span>
      {selected && <Check size={14} aria-hidden />}
    </PopoverMenuItem>;
  }

  return <SettingsSection title={t("Appearance")} subtitle={t("Choose the app theme and colors.")}>
    <div className="settings-field settings-theme-field">
      <div className="settings-field-label" id={labelId}>{t("Theme")}</div>
      <div className="settings-theme-picker" ref={menu.containerRef} onKeyDown={onMenuKeyDown}>
        <MenuTrigger isOpen={menu.isOpen} className="settings-theme-trigger"
          aria-label={`${t("Theme")}: ${t(activeTheme.label)}`} aria-controls={menu.isOpen ? popupId : undefined}
          onClick={menu.toggle}>
          {badge(appSettings.theme)}
          <span>{t(activeTheme.label)}</span>
          <ChevronDown size={14} aria-hidden />
        </MenuTrigger>
        {menu.isOpen && <PopoverSurface role="menu" id={popupId} aria-labelledby={labelId}
          className="settings-theme-popup">
          {STANDARD.map(option)}
          <div className="settings-theme-group-label" role="presentation">{t("Nocturne themes")}</div>
          <div role="group" aria-label={t("Nocturne themes")}>{MONITOR.map(option)}</div>
        </PopoverSurface>}
      </div>
    </div>
    <SettingsCodexImport appSettings={appSettings} onUpdateAppSettings={onUpdateAppSettings} />
    <SettingsColorControls appSettings={appSettings} onUpdateAppSettings={onUpdateAppSettings} />
    <SettingsChatArt />
  </SettingsSection>;
}

