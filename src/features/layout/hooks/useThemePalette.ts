import { useSyncExternalStore } from "react";
import type { ThemePreference } from "@/types";

const SYSTEM_LIGHT = "(prefers-color-scheme: light)";
export const THEME_PALETTES = {
  light: { accent: "#438DD0", background: "#F5F6F7", foreground: "#0E1118" },
  dark: { accent: "#62B7FF", background: "#171719", foreground: "#E6E6E6" },
  dim: { accent: "#91ADCB", background: "#22252C", foreground: "#D5DBE4" },
  sakura: { accent: "#E798AF", background: "#251B23", foreground: "#F5E1E9" },
  orbit: { accent: "#A99AF8", background: "#191C30", foreground: "#E6E9FF" },
  terminal: { accent: "#82CE9D", background: "#18221D", foreground: "#DCEEE2" },
} satisfies Record<Exclude<ThemePreference, "system">, Record<"accent" | "background" | "foreground", string>>;

function subscribeToSystemTheme(onChange: () => void) {
  const query = window.matchMedia?.(SYSTEM_LIGHT);
  query?.addEventListener?.("change", onChange);
  return () => query?.removeEventListener?.("change", onChange);
}

function isSystemLight() {
  return window.matchMedia?.(SYSTEM_LIGHT).matches ?? false;
}

export function useThemePalette(theme: ThemePreference) {
  const systemLight = useSyncExternalStore(subscribeToSystemTheme, isSystemLight, () => false);
  return THEME_PALETTES[theme === "system" ? (systemLight ? "light" : "dark") : theme];
}
