const KEYS = ["sidebarWidth", "rightPanelWidth", "sidebarCollapsed", "rightPanelCollapsed"] as const;
type LayoutKey = (typeof KEYS)[number];
export type LayoutImport = Partial<Record<LayoutKey, number | boolean>>;
export const IMPORTED_LAYOUT_EVENT = "nocturne:layout-import";

export function readLayoutImport(source: unknown): LayoutImport {
  const layout = (source as { layout?: Record<string, unknown> } | null)?.layout;
  const result: LayoutImport = {};
  for (const key of KEYS) {
    const value = layout?.[key];
    if (key.endsWith("Width")
      ? typeof value === "number" && Number.isFinite(value) && value > 0
      : typeof value === "boolean") {
      result[key] = value as number | boolean;
    }
  }
  return result;
}

export function snapshotImportedLayout(layout: LayoutImport) {
  return Object.fromEntries(KEYS.filter((key) => key in layout).map((key) => [
    key, localStorage.getItem(`nocturne.${key}`),
  ]));
}

export function applyImportedLayout(layout: LayoutImport | Record<string, string | null>) {
  for (const key of KEYS) {
    if (!(key in layout)) continue;
    const value = layout[key];
    if (value == null) localStorage.removeItem(`nocturne.${key}`);
    else localStorage.setItem(`nocturne.${key}`, String(value));
  }
  if ("sidebarWidth" in layout) localStorage.setItem("nocturne.sidebarWidthLayout", "2");
  if (Object.keys(layout).length) window.dispatchEvent(new CustomEvent(IMPORTED_LAYOUT_EVENT, { detail: layout }));
}
