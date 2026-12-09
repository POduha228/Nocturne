import type { ComponentProps } from "react";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw";
import { MainHeaderActions } from "@app/components/MainHeaderActions";
import { WorkspaceHome } from "@/features/workspaces/components/WorkspaceHome";
import { Bot, Terminal } from "lucide-react";
import { useUiTranslation } from "@/i18n/uiLanguage";

type UseMainAppDisplayNodesArgs = {
  openAgentTerminal: (provider: "claude" | "other") => void;
  showCompactCodexThreadActions: boolean;
  handleMobileThreadRefresh: () => void;
  mobileThreadRefreshLoading: boolean;
  centerMode: "chat" | "diff";
  gitDiffViewStyle: "split" | "unified";
  setGitDiffViewStyle: (style: "split" | "unified") => void;
  isCompact: boolean;
  rightPanelCollapsed: boolean;
  sidebarToggleProps: Parameters<typeof MainHeaderActions>[0]["sidebarToggleProps"];
  workspaceHomeProps: ComponentProps<typeof WorkspaceHome> | null;
};

export function useMainAppDisplayNodes({
  openAgentTerminal,
  showCompactCodexThreadActions,
  handleMobileThreadRefresh,
  mobileThreadRefreshLoading,
  centerMode,
  gitDiffViewStyle,
  setGitDiffViewStyle,
  isCompact,
  rightPanelCollapsed,
  sidebarToggleProps,
  workspaceHomeProps,
}: UseMainAppDisplayNodesArgs) {
  const translate = useUiTranslation();
  const mainHeaderActionsNode = (
    <>
      {showCompactCodexThreadActions ? (
        <button
          type="button"
          className="ghost main-header-action ds-tooltip-trigger"
          onClick={handleMobileThreadRefresh}
          data-tauri-drag-region="false"
          aria-label="Refresh current thread from server"
          title="Refresh current thread from server"
          data-tooltip="Refresh current thread from server"
          data-tooltip-placement="bottom"
          disabled={mobileThreadRefreshLoading}
        >
          <RefreshCw
            className={`compact-codex-refresh-icon${mobileThreadRefreshLoading ? " spinning" : ""}`}
            size={14}
            aria-hidden
          />
        </button>
      ) : null}
      <MainHeaderActions
        centerMode={centerMode}
        gitDiffViewStyle={gitDiffViewStyle}
        onSelectDiffViewStyle={setGitDiffViewStyle}
        isCompact={isCompact}
        rightPanelCollapsed={rightPanelCollapsed}
        sidebarToggleProps={sidebarToggleProps}
      />
      {!isCompact && (
        <div className="project-agent-tools">
          <button type="button" className="ghost main-header-action"
            title={translate("Open Claude Code terminal")}
            onClick={() => openAgentTerminal("claude")}
          >
            <Bot size={14} aria-hidden />
            <span>Claude Code</span>
          </button>
          <button type="button" className="ghost main-header-action"
            title={translate("Open another agent terminal")}
            onClick={() => openAgentTerminal("other")}
          >
            <Terminal size={14} aria-hidden />
            <span>{translate("External agent")}</span>
          </button>
        </div>
      )}
    </>
  );

  const workspaceHomeNode = workspaceHomeProps ? <WorkspaceHome {...workspaceHomeProps} /> : null;

  return {
    mainHeaderActionsNode,
    workspaceHomeNode,
  };
}
