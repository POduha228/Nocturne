/** @vitest-environment jsdom */
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { writeTerminalSession } from "@/services/tauri";
import { useAgentTerminalLauncher } from "./useAgentTerminalLauncher";

vi.mock("@/services/tauri", () => ({ writeTerminalSession: vi.fn(async () => {}) }));
afterEach(cleanup);

it("starts Claude once when its own workspace terminal is ready", async () => {
  const ensureTerminalWithTitle = vi.fn((_workspaceId: string, id: string) => id);
  const openTerminal = vi.fn();
  const { result, rerender } = renderHook(({ readyKey }: { readyKey: string | null }) =>
    useAgentTerminalLauncher({
      workspaceId: "workspace", activeTerminalId: "agent:claude", readyKey,
      terminalTabs: [{ id: "agent:claude", title: "Claude Code" }],
      ensureTerminalWithTitle, openTerminal,
    }), { initialProps: { readyKey: null as string | null } },
  );
  act(() => result.current("claude"));
  expect(ensureTerminalWithTitle).toHaveBeenCalledWith("workspace", "agent:claude", "Claude Code");
  expect(openTerminal).toHaveBeenCalledTimes(1);
  expect(writeTerminalSession).not.toHaveBeenCalled();
  rerender({ readyKey: "another-workspace:agent:claude" });
  expect(writeTerminalSession).not.toHaveBeenCalled();
  rerender({ readyKey: "workspace:agent:claude" });
  expect(writeTerminalSession).toHaveBeenCalledWith("workspace", "agent:claude", "claude\n");
  act(() => result.current("claude"));
  expect(writeTerminalSession).toHaveBeenCalledTimes(1);
});
