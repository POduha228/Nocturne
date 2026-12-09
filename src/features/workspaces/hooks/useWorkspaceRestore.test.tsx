/** @vitest-environment jsdom */
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { WorkspaceInfo } from "@/types";
import { useWorkspaceRestore } from "./useWorkspaceRestore";

afterEach(cleanup);

it("waits for settings, workspace connections and history before completing startup", async () => {
  const workspace: WorkspaceInfo = {
    id: "local", name: "Local", path: "/workspace", connected: false,
    settings: { sidebarCollapsed: false },
  };
  const connectWorkspace = vi.fn(async () => {});
  let finishHistory!: () => void;
  const listThreadsForWorkspaces = vi.fn(() => new Promise<void>((resolve) => {
    finishHistory = resolve;
  }));
  const { result, rerender } = renderHook(({ ready }) => useWorkspaceRestore({
    workspaces: [workspace], hasLoaded: true, ready, connectWorkspace, listThreadsForWorkspaces,
  }), { initialProps: { ready: false } });

  expect(result.current).toBe(true);
  expect(connectWorkspace).not.toHaveBeenCalled();
  rerender({ ready: true });
  await waitFor(() => expect(listThreadsForWorkspaces).toHaveBeenCalledWith(
    [{ ...workspace, connected: true }], { preloadHistory: true },
  ));
  expect(result.current).toBe(true);
  await act(async () => finishHistory());
  expect(result.current).toBe(false);
  expect(connectWorkspace).toHaveBeenCalledTimes(1);
});
