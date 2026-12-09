import { useUiTranslation } from "@/i18n/uiLanguage";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import Folder from "lucide-react/dist/esm/icons/folder";
import FolderOpen from "lucide-react/dist/esm/icons/folder-open";
import { useId, type MouseEvent } from "react";

import type { WorkspaceInfo } from "../../../types";

type WorkspaceCardProps = {
  workspace: WorkspaceInfo;
  workspaceName?: React.ReactNode;
  summary?: string | null;
  isActive: boolean;
  isCollapsed: boolean;
  disclosureRow?: boolean;
  addMenuOpen: boolean;
  addMenuWidth: number;
  onSelectWorkspace: (id: string) => void;
  onShowWorkspaceMenu: (event: MouseEvent, workspaceId: string) => void;
  onToggleWorkspaceCollapse: (workspaceId: string, collapsed: boolean) => void;
  onConnectWorkspace: (workspace: WorkspaceInfo) => void;
  onToggleAddMenu: (anchor: {
    workspaceId: string;
    top: number;
    left: number;
    width: number;
  } | null) => void;
  children?: React.ReactNode;
};

export function WorkspaceCard({
  workspace,
  workspaceName,
  summary = null,
  isActive,
  isCollapsed,
  disclosureRow = false,
  addMenuOpen,
  addMenuWidth,
  onSelectWorkspace,
  onShowWorkspaceMenu,
  onToggleWorkspaceCollapse,
  onConnectWorkspace,
  onToggleAddMenu,
  children,
}: WorkspaceCardProps) {
  const translateUi = useUiTranslation();
  const contentId = useId();
  const contentCollapsedClass = isCollapsed ? " collapsed" : "";

  return (
    <div className={`workspace-card${disclosureRow ? " workspace-disclosure" : ""}`}>
      {disclosureRow ? (
        <div
          className={`workspace-disclosure-row${isActive ? " is-active" : ""}`}
          onContextMenu={(event) => onShowWorkspaceMenu(event, workspace.id)}
        >
          <button
            type="button"
            className="workspace-disclosure-trigger"
            aria-expanded={!isCollapsed}
            aria-controls={contentId}
            onClick={() => onToggleWorkspaceCollapse(workspace.id, !isCollapsed)}
          >
            <ChevronRight className="workspace-disclosure-chevron" size={14} aria-hidden />
            {isCollapsed ? <Folder size={15} aria-hidden /> : <FolderOpen size={15} aria-hidden />}
            <span className="workspace-name">{workspaceName ?? workspace.name}</span>
          </button>
          {!workspace.connected && (
            <button
              type="button"
              className="workspace-disclosure-connect"
              onClick={() => onConnectWorkspace(workspace)}
            >
              {translateUi("Connect")}
            </button>
          )}
        </div>
      ) : (
        <div
          className={`workspace-row ${isActive ? "active" : ""}`}
          role="button"
          tabIndex={0}
          onClick={() => onSelectWorkspace(workspace.id)}
          onContextMenu={(event) => onShowWorkspaceMenu(event, workspace.id)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelectWorkspace(workspace.id);
            }
          }}
        >
          <div className="workspace-copy">
            <div className="workspace-name-row">
              <div className="workspace-title">
                <span className="workspace-name">{workspaceName ?? workspace.name}</span>
                <button
                  className={`workspace-toggle ${isCollapsed ? "" : "expanded"}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleWorkspaceCollapse(workspace.id, !isCollapsed);
                  }}
                  data-tauri-drag-region="false"
                  aria-label={isCollapsed ? "Show agents" : "Hide agents"}
                  aria-expanded={!isCollapsed}
                >
                  <span className="workspace-toggle-icon">›</span>
                </button>
              </div>
            </div>
            {summary && <div className="workspace-summary">{summary}</div>}
          </div>
          <div className="workspace-actions">
            <button
              className="ghost workspace-add"
              onClick={(event) => {
                event.stopPropagation();
                const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
                const left = Math.min(
                  Math.max(rect.left, 12),
                  window.innerWidth - addMenuWidth - 12,
                );
                const top = rect.bottom + 8;
                onToggleAddMenu(
                  addMenuOpen
                    ? null
                    : {
                        workspaceId: workspace.id,
                        top,
                        left,
                        width: addMenuWidth,
                      },
                );
              }}
              data-tauri-drag-region="false"
              aria-label={translateUi("Add agent options")}
              aria-expanded={addMenuOpen}
            >
              +
            </button>
            {!workspace.connected && (
              <span
                className="connect"
                title={translateUi("Connect workspace context to the shared Codex server")}
                onClick={(event) => {
                  event.stopPropagation();
                  onConnectWorkspace(workspace);
                }}
              >
                connect
              </span>
          )}
        </div>
      </div>
      )}
      <div
        className={`workspace-card-content${contentCollapsedClass}`}
        id={contentId}
        aria-hidden={isCollapsed}
        inert={isCollapsed ? true : undefined}
      >
        <div className="workspace-card-content-inner">{children}</div>
      </div>
    </div>
  );
}
