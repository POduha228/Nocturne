import { useUiTranslation } from "@/i18n/uiLanguage";
import type { MouseEvent, MutableRefObject } from "react";
import Plus from "lucide-react/dist/esm/icons/plus";

import type { ThreadSummary, WorkspaceInfo } from "../../../types";
import type { ThreadStatusById } from "../../../utils/threadStatus";
import { PinnedThreadList } from "./PinnedThreadList";
import { SidebarProjectPicker } from "./SidebarProjectPicker";
import type { SidebarOverlayMenuAnchor, ThreadBucket } from "./sidebarTypes";

type SidebarThreadsOnlySectionProps = {
  threadBuckets: ThreadBucket[];
  activeWorkspaceId: string | null;
  activeThreadId: string | null;
  threadStatusById: ThreadStatusById;
  pendingUserInputKeys?: Set<string>;
  getThreadTime: (thread: ThreadSummary) => string | null;
  getThreadArgsBadge?: (workspaceId: string, threadId: string) => string | null;
  isThreadPinned: (workspaceId: string, threadId: string) => boolean;
  onSelectThread: (workspaceId: string, threadId: string) => void;
  onShowThreadMenu: (
    event: MouseEvent,
    workspaceId: string,
    threadId: string,
    canPin: boolean,
  ) => void;
  getWorkspaceLabel: (workspaceId: string) => string | null;
  addMenuOpen: boolean;
  addMenuAnchor: SidebarOverlayMenuAnchor | null;
  addMenuRef: MutableRefObject<HTMLDivElement | null>;
  projectOptionsForNewThread: WorkspaceInfo[];
  onToggleAddMenu: (event: MouseEvent<HTMLButtonElement>) => void;
  onCreateThreadInProject: (workspace: WorkspaceInfo) => void;
  showAddAction?: boolean;
};

export function SidebarThreadsOnlySection({
  threadBuckets,
  activeWorkspaceId,
  activeThreadId,
  threadStatusById,
  pendingUserInputKeys,
  getThreadTime,
  getThreadArgsBadge,
  isThreadPinned,
  onSelectThread,
  onShowThreadMenu,
  getWorkspaceLabel,
  addMenuOpen,
  addMenuAnchor,
  addMenuRef,
  projectOptionsForNewThread,
  onToggleAddMenu,
  onCreateThreadInProject,
  showAddAction = true,
}: SidebarThreadsOnlySectionProps) {
  const translateUi = useUiTranslation();
  return (
    <div className="workspace-group">
      <div className="sidebar-section-header workspace-group-header-all-threads">
        <div className="sidebar-section-title">{translateUi("Recent conversations")}</div>
        {showAddAction && <button
          className="ghost all-threads-add"
          onClick={onToggleAddMenu}
          data-tauri-drag-region="false"
          aria-label={translateUi("New thread in project")}
          title={translateUi("New thread in project")}
          aria-expanded={addMenuOpen}
          disabled={projectOptionsForNewThread.length === 0}
        >
          <Plus aria-hidden />
        </button>}
      </div>
      {threadBuckets.map((bucket) => (
        <div key={bucket.id} className="thread-bucket">
          <div className="thread-bucket-header">
            <div className="thread-bucket-label">{bucket.label}</div>
          </div>
          <PinnedThreadList
            rows={bucket.rows}
            activeWorkspaceId={activeWorkspaceId}
            activeThreadId={activeThreadId}
            threadStatusById={threadStatusById}
            pendingUserInputKeys={pendingUserInputKeys}
            getThreadTime={getThreadTime}
            getThreadArgsBadge={getThreadArgsBadge}
            isThreadPinned={isThreadPinned}
            onSelectThread={onSelectThread}
            onShowThreadMenu={onShowThreadMenu}
            getWorkspaceLabel={getWorkspaceLabel}
          />
        </div>
      ))}
      {showAddAction && (
        <SidebarProjectPicker
          anchor={addMenuAnchor}
          menuRef={addMenuRef}
          projects={projectOptionsForNewThread}
          onSelect={onCreateThreadInProject}
        />
      )}
    </div>
  );
}
