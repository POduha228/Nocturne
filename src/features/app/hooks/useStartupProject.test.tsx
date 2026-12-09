// @vitest-environment jsdom

import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useStartupProject } from "./useStartupProject";

it("opens the last project once after startup is ready", () => {
  const openDraft = vi.fn();
  const workspaces = [
    { id: "first", name: "First", path: "D:/first", connected: true, settings: { sidebarCollapsed: false } },
    { id: "last", name: "Last", path: "D:/last", connected: true, settings: { sidebarCollapsed: false } },
  ];
  const key = "nocturne.last-desktop-project";
  window.localStorage.setItem(key, "last");
  try {
    const { result, rerender, unmount } = renderHook(
      ({ ready }) => useStartupProject({ ready, isCompact: false, workspaces, activeWorkspaceId: null, openDraft }),
      { initialProps: { ready: false } },
    );
    expect(result.current).toBe(true);
    expect(openDraft).not.toHaveBeenCalled();
    rerender({ ready: true });
    rerender({ ready: true });
    expect(openDraft).toHaveBeenCalledExactlyOnceWith("last");
    expect(result.current).toBe(false);
    unmount();
  } finally {
    window.localStorage.removeItem(key);
  }
});
