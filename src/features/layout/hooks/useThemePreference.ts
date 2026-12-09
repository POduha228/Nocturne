import { useEffect } from "react";
import type { AppSettings, ThemePreference } from "../../../types";
import { useThemePalette } from "./useThemePalette";

export function useThemePreference(theme: ThemePreference, colors?: AppSettings["appearanceColors"]) {
  const palette = useThemePalette(theme);
  useEffect(() => {
    try {
      const accent = localStorage.getItem("nocturne.startupAccent");
      if (accent && /^#[\da-f]{6}$/i.test(accent)) {
        document.documentElement.style.setProperty("--startup-saved-accent", accent);
      }
    } catch { /* The indicator uses the theme foreground if storage is unavailable. */ }
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") {
      delete root.dataset.theme;
      return;
    }
    root.dataset.theme = theme === "light" || theme === "dim" ? theme : "dark";
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const keys = ["accent", "background", "foreground"] as const;
    for (const key of keys) {
      const property = `--appearance-${key}`;
      const value = colors?.[key];
      const valid = typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
      root.style.setProperty(`--theme-${key}`, palette[key]);
      root.toggleAttribute(`data-appearance-${key}`, valid);
      if (valid) root.style.setProperty(property, value);
    }
    return () => {
      for (const key of keys) {
        root.style.removeProperty(`--appearance-${key}`);
        root.style.removeProperty(`--theme-${key}`);
        root.removeAttribute(`data-appearance-${key}`);
      }
    };
  }, [colors, palette]);
}
