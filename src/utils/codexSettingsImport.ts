import type { AppSettings } from "@/types";
import { DEFAULT_CODE_FONT_FAMILY, DEFAULT_UI_FONT_FAMILY } from "./fonts";

type SettingsPatch = Partial<AppSettings>;
const THEME_PREFIX = "codex-theme-v1:";

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function hex(value: unknown) {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value.toUpperCase() : undefined;
}

function font(value: unknown, fallback: string) {
  if (value === null || (typeof value === "string" && !value.trim())) return fallback;
  return typeof value === "string" && /^[\p{L}\p{N} _.-]{1,120}$/u.test(value.trim())
    ? `"${value.trim()}", ${fallback}`
    : undefined;
}

function readTheme(source: unknown): SettingsPatch {
  const data = record(source);
  if (!data) return {};
  const theme = record(data.theme) ?? data;
  const colors = record(data.appearanceColors) ?? theme;
  const entries = {
    accent: hex(colors.accent),
    background: hex(colors.surface ?? colors.background),
    foreground: hex(colors.ink ?? colors.foreground),
  };
  const appearanceColors = Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));
  const settings: SettingsPatch = {};
  if (Object.keys(appearanceColors).length) settings.appearanceColors = appearanceColors;
  const variant = data.variant ?? data.theme;
  if (variant === "light" || variant === "dark" || variant === "system" || variant === "dim") settings.theme = variant;
  const fonts = record(theme.fonts);
  const uiFont = font(fonts?.ui, DEFAULT_UI_FONT_FAMILY);
  const codeFont = font(fonts?.code, DEFAULT_CODE_FONT_FAMILY);
  if (uiFont) settings.uiFontFamily = uiFont;
  if (codeFont) settings.codeFontFamily = codeFont;
  return settings;
}

function composerDefaults(model: unknown, effort: unknown): SettingsPatch {
  const settings: SettingsPatch = {};
  if (typeof model === "string" && /^[\w./-]+$/.test(model)) settings.lastComposerModelId = model;
  if (typeof effort === "string" && /^(none|minimal|low|medium|high|xhigh|max|ultra)$/.test(effort)) {
    settings.lastComposerReasoningEffort = effort;
  }
  return settings;
}

export function parseDetectedCodexSettings(source: unknown): SettingsPatch {
  const data = record(source);
  return { ...readTheme(data), ...composerDefaults(data?.model, data?.reasoningEffort) };
}

function readComposerDefaults(source: string): SettingsPatch {
  const defaults = new Map<string, string>();
  const newThread = new Map<string, string>();
  let section = "";
  let multiline: string | undefined;
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (multiline) {
      if (line.includes(multiline)) multiline = undefined;
      continue;
    }
    const opening = line.match(/^[^#=]+?=\s*("""|''')/);
    if (opening) {
      if (!line.slice(opening[0].length).includes(opening[1])) multiline = opening[1];
      continue;
    }
    if (line.startsWith("[")) {
      section = line.match(/^\[\s*([\w.]+)\s*\]\s*(?:#.*)?$/)?.[1] ?? "other";
      continue;
    }
    const match = line.match(/^(model|model_reasoning_effort)\s*=\s*(["'])([\w./-]+)\2\s*(?:#.*)?$/);
    if (match && (section === "" || section === "models.new_thread")) {
      (section === "" ? defaults : newThread).set(match[1], match[3]);
    }
  }
  return composerDefaults(
    newThread.get("model") ?? defaults.get("model"),
    newThread.get("model_reasoning_effort") ?? defaults.get("model_reasoning_effort"),
  );
}

export function parseCodexSettingsImport(contents: string): SettingsPatch {
  const source = contents.trim();
  const settings = source.startsWith(THEME_PREFIX)
    ? readTheme(JSON.parse(source.slice(THEME_PREFIX.length)))
    : source.startsWith("{") ? readTheme(JSON.parse(source)) : readComposerDefaults(source);
  if (Object.keys(settings).length === 0) throw new Error("No supported settings");
  return settings;
}
