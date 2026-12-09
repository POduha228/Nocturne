import { useEffect, useState } from "react";
import type { WorkspaceInfo } from "@/types";

const STORAGE_KEY = "nocturne.last-desktop-project";

export function useStartupProject({
  ready,
  isCompact,
  workspaces,
  activeWorkspaceId,
  openDraft,
}: {
  ready: boolean;
  isCompact: boolean;
  workspaces: WorkspaceInfo[];
  activeWorkspaceId: string | null;
  openDraft: (workspaceId: string) => void;
}) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!ready || initialized) return;
    setInitialized(true);
    if (isCompact || activeWorkspaceId) return;

    let rememberedId: string | null = null;
    try {
      rememberedId = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage may be unavailable in the webview.
    }
    const project = workspaces.find(({ id }) => id === rememberedId)
      ?? workspaces.find(({ kind }) => !kind || kind === "main")
      ?? workspaces[0];
    if (project) openDraft(project.id);
  }, [ready, initialized, isCompact, activeWorkspaceId, workspaces, openDraft]);

  useEffect(() => {
    if (!initialized || isCompact || !activeWorkspaceId) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, activeWorkspaceId);
    } catch {
      // The next launch can still choose a project from the workspace list.
    }
  }, [initialized, isCompact, activeWorkspaceId]);

  return !initialized;
}
