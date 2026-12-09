import { useEffect, useRef, useState } from "react";
import type { WorkspaceInfo } from "../../../types";

const WORKSPACE_CONNECTION_BATCH_SIZE = 3;

type WorkspaceRestoreOptions = {
  workspaces: WorkspaceInfo[];
  hasLoaded: boolean;
  ready?: boolean;
  connectWorkspace: (workspace: WorkspaceInfo) => Promise<void>;
  listThreadsForWorkspaces: (
    workspaces: WorkspaceInfo[],
    options?: { preloadHistory?: boolean },
  ) => Promise<void>;
};

export function useWorkspaceRestore({
  workspaces,
  hasLoaded,
  ready = true,
  connectWorkspace,
  listThreadsForWorkspaces,
}: WorkspaceRestoreOptions) {
  const restoredWorkspaces = useRef(new Set<string>());
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    if (!hasLoaded || !ready) {
      return;
    }
    const pending = workspaces.filter(
      (workspace) => !restoredWorkspaces.current.has(workspace.id),
    );
    if (pending.length === 0) {
      if (workspaces.length === 0) {
        setRestoring(false);
      }
      return;
    }
    pending.forEach((workspace) => {
      restoredWorkspaces.current.add(workspace.id);
    });
    void (async () => {
      const connectedTargets: WorkspaceInfo[] = [];
      for (let start = 0; start < pending.length; start += WORKSPACE_CONNECTION_BATCH_SIZE) {
        const batch = pending.slice(start, start + WORKSPACE_CONNECTION_BATCH_SIZE);
        const connected = await Promise.all(batch.map(async (workspace) => {
          try {
            if (!workspace.connected) {
              await connectWorkspace(workspace);
            }
            return { ...workspace, connected: true };
          } catch {
            // Connection errors are available in the debug panel.
            return null;
          }
        }));
        connectedTargets.push(...connected.filter((workspace) => workspace !== null));
      }
      if (connectedTargets.length > 0) {
        await listThreadsForWorkspaces(connectedTargets, {
          preloadHistory: true,
        });
      }
    })().catch((error: unknown) => {
      console.error("Failed to restore workspace history", error);
    }).finally(() => setRestoring(false));
  }, [connectWorkspace, hasLoaded, listThreadsForWorkspaces, ready, workspaces]);
  return restoring;
}
