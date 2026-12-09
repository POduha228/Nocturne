import { useEffect, useRef, useState } from "react";
import { useUiTranslation } from "@/i18n/uiLanguage";
import { writeTerminalSession } from "@/services/tauri";
import { pushErrorToast } from "@/services/toasts";
import type { TerminalTab } from "./useTerminalTabs";

type Options = {
  workspaceId: string | null;
  activeTerminalId: string | null;
  readyKey: string | null;
  terminalTabs: TerminalTab[];
  ensureTerminalWithTitle: (workspaceId: string, id: string, title: string) => string;
  openTerminal: () => void;
};

export function useAgentTerminalLauncher({
  workspaceId,
  activeTerminalId,
  readyKey,
  terminalTabs,
  ensureTerminalWithTitle,
  openTerminal,
}: Options) {
  const translate = useUiTranslation();
  const started = useRef(new Set<string>());
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    if (!workspaceId || !activeTerminalId) return;
    const key = `${workspaceId}:${activeTerminalId}`;
    if (pending !== key || readyKey !== key || started.current.has(key)) return;
    setPending(null);
    started.current.add(key);
    void writeTerminalSession(workspaceId, activeTerminalId, "claude\n").catch((error: unknown) => {
      started.current.delete(key);
      pushErrorToast({ title: translate("Could not start Claude Code"), message: String(error) });
    });
  }, [activeTerminalId, pending, readyKey, translate, workspaceId]);

  return (provider: "claude" | "other") => {
    if (!workspaceId) return;
    const terminalId = provider === "claude" ? "agent:claude" : "agent:external";
    const title = provider === "claude" ? "Claude Code" : translate("External agent");
    const key = `${workspaceId}:${terminalId}`;
    if (provider === "claude") {
      if (!terminalTabs.some((tab) => tab.id === terminalId)) {
        started.current.delete(key);
      }
      if (!started.current.has(key)) {
        setPending(key);
      }
    }
    ensureTerminalWithTitle(workspaceId, terminalId, title);
    openTerminal();
  };
}
