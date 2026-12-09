import { useUiTranslation } from "@/i18n/uiLanguage";
import { Gauge, ScrollText, Settings, User, X } from "lucide-react";
import type { AccountSnapshot, RateLimitSnapshot } from "../../../types";
import {
  MenuTrigger,
  PopoverMenuItem,
  PopoverSurface,
} from "../../design-system/components/popover/PopoverPrimitives";
import { useMenuController } from "../hooks/useMenuController";
import { getUsageLabels } from "../utils/usageLabels";

type SidebarBottomRailProps = {
  placement?: "inline" | "navigation" | "logs";
  accountRateLimits: RateLimitSnapshot | null;
  usageShowRemaining: boolean;
  onUsageShowRemainingChange?: (value: boolean) => void;
  accountInfo: AccountSnapshot | null;
  activeWorkspaceId: string | null;
  onOpenSettings: () => void;
  onOpenUsage?: () => void;
  onOpenDebug: () => void;
  showDebugButton: boolean;
  accountSwitching: boolean;
  onSwitchAccount: () => void;
  onCancelSwitchAccount: () => void;
};

function UsageRow({ label, percent, resetLabel, compact = false, remaining = false }: {
  label: string;
  percent: number | null;
  resetLabel: string | null;
  compact?: boolean;
  remaining?: boolean;
}) {
  const translate = useUiTranslation();
  const value = percent === null ? "—" : compact
    ? translate(remaining ? "{percent}% remaining" : "{percent}% used").replace("{percent}", String(percent))
    : `${percent}%`;
  return (
    <div className="sidebar-usage-row">
      <div className="sidebar-usage-row-head">
        <span className="sidebar-usage-name">{label}</span>
        <span className="sidebar-usage-value">{value}</span>
      </div>
      {!compact && <div className="sidebar-usage-bar" aria-hidden>
        <span className="sidebar-usage-bar-fill" style={{ width: `${percent ?? 0}%` }} />
      </div>}
      {resetLabel && !compact && <div className="sidebar-usage-reset">{resetLabel}</div>}
    </div>
  );
}

export function SidebarBottomRail({
  placement = "inline",
  accountRateLimits,
  usageShowRemaining,
  onUsageShowRemainingChange,
  accountInfo,
  activeWorkspaceId,
  onOpenSettings,
  onOpenUsage,
  onOpenDebug,
  showDebugButton,
  accountSwitching,
  onSwitchAccount,
  onCancelSwitchAccount,
}: SidebarBottomRailProps) {
  const translateUi = useUiTranslation();
  const usageMenu = useMenuController();
  const accountMenu = useMenuController();
  const usage = getUsageLabels(accountRateLimits, usageShowRemaining);
  const accountEmail = accountInfo?.email?.trim();
  const accountLabel = accountEmail || translateUi(accountInfo?.type === "apikey" ? "API key" : "Sign in to Codex");
  const canSignIn = !accountInfo;
  const hasWorkspace = Boolean(activeWorkspaceId);
  const compactUsage = placement === "navigation";
  const planType = accountRateLimits?.planType?.trim() || accountInfo?.planType?.trim();
  const planLabel = planType && planType.toLowerCase() !== "unknown"
    ? planType.replace(/[_-]+/g, " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
    : null;
  const credits = accountRateLimits?.credits;
  const creditBalance = credits?.unlimited
    ? translateUi("Unlimited")
    : credits?.balance?.trim() || (credits?.hasCredits === false ? "0" : null);

  const usagePanel = (
    <div className="sidebar-usage-panel">
      <div className="sidebar-usage-header">
        <div className="sidebar-usage-kicker">
          {compactUsage && planLabel
            ? translateUi("Resource source: your {plan} plan").replace("{plan}", planLabel)
            : translateUi(compactUsage ? "Usage limits" : "Usage")}
        </div>
        {!compactUsage && usage.creditsLabel && <div className="sidebar-usage-credits">{usage.creditsLabel}</div>}
      </div>
      <div className="sidebar-usage-list">
        <UsageRow label={translateUi(compactUsage && accountRateLimits?.primary?.windowDurationMins === 300 ? "5-hour limit" : "Session")}
          percent={usage.sessionPercent} resetLabel={usage.sessionResetLabel} compact={compactUsage} remaining={usageShowRemaining} />
        {usage.showWeekly && (
          <UsageRow label={translateUi(compactUsage && accountRateLimits?.secondary?.windowDurationMins === 10080 ? "Weekly limit" : "Weekly")}
            percent={usage.weeklyPercent} resetLabel={usage.weeklyResetLabel} compact={compactUsage} remaining={usageShowRemaining} />
        )}
        {compactUsage && creditBalance && (
          <div className="sidebar-usage-row-head">
            <span className="sidebar-usage-name">{translateUi("Credits")}</span>
            <span className="sidebar-usage-value">{creditBalance}</span>
          </div>
        )}
      </div>
    </div>
  );
  const accountControl = (
    <div className="sidebar-account-menu" ref={accountMenu.containerRef}>
      <MenuTrigger
        isOpen={accountMenu.isOpen}
        popupRole="dialog"
        className={placement === "navigation"
          ? "icon-button desktop-navigation-button desktop-navigation-circle desktop-navigation-account"
          : "ghost sidebar-labeled-button sidebar-account-trigger"}
        activeClassName="is-open"
        onClick={accountMenu.toggle}
        aria-label={translateUi("Account")}
        title={translateUi("Account")}
      >
        <User size={15} aria-hidden />
        {placement === "inline" && <span>{translateUi("Account")}</span>}
      </MenuTrigger>
      {accountMenu.isOpen && (
        <PopoverSurface className="sidebar-account-popover" role="dialog" aria-label={translateUi("Account")}>
          <div className="sidebar-account-title">{translateUi("Account")}</div>
          <div className="sidebar-account-value">{accountLabel}</div>
          {canSignIn && (
            <div className="sidebar-account-actions-row">
              <button type="button" className="primary sidebar-account-action"
                onClick={onSwitchAccount}
                disabled={accountSwitching || !hasWorkspace}
                aria-busy={accountSwitching}
                title={!hasWorkspace ? translateUi("Open a project to manage the account") : undefined}
              >
                <span className="sidebar-account-action-content">
                  {accountSwitching && <span className="sidebar-account-spinner" aria-hidden />}
                  <span>{translateUi("Sign in")}</span>
                </span>
              </button>
              {accountSwitching && (
                <button type="button" className="secondary sidebar-account-cancel"
                  onClick={onCancelSwitchAccount}
                  disabled={!hasWorkspace}
                  aria-label={translateUi("Cancel account switch")}
                >
                  <X size={12} aria-hidden />
                </button>
              )}
            </div>
          )}
          {canSignIn && !hasWorkspace && <div className="sidebar-account-note">{translateUi("Open a project to manage the account")}</div>}
        </PopoverSurface>
      )}
    </div>
  );

  if (placement === "navigation") {
    return (
      <div className="desktop-navigation-footer">
        <div className="desktop-navigation-usage" ref={usageMenu.containerRef}>
          <MenuTrigger
            isOpen={usageMenu.isOpen}
            popupRole="dialog"
            onClick={usageMenu.toggle}
            className="icon-button desktop-navigation-button desktop-navigation-circle desktop-navigation-meter"
            aria-label={translateUi("Usage limits")}
            title={translateUi("Usage limits")}
          >
            <Gauge size={16} aria-hidden />
            {usage.sessionPercent !== null && (
              <svg className="desktop-navigation-meter-ring" viewBox="0 0 36 36" aria-hidden>
                <circle cx="18" cy="18" r="16" pathLength="100" strokeDasharray={`${usage.sessionPercent} 100`} />
              </svg>
            )}
          </MenuTrigger>
          {usageMenu.isOpen && (
            <PopoverSurface className="sidebar-account-popover" role="dialog" aria-label={translateUi("Usage limits")}>
              {usagePanel}
              {onUsageShowRemainingChange && (
                <label className="sidebar-usage-footer sidebar-usage-preference">
                  {translateUi("Show remaining limits")}
                  <input type="checkbox" role="switch" checked={usageShowRemaining}
                    onChange={(event) => onUsageShowRemainingChange(event.currentTarget.checked)} />
                </label>
              )}
              {onOpenUsage && (
                <div className="sidebar-usage-footer">
                  <PopoverMenuItem onClick={() => {
                    usageMenu.close();
                    onOpenUsage();
                  }}>
                    {translateUi("Manage usage")}
                  </PopoverMenuItem>
                </div>
              )}
            </PopoverSurface>
          )}
        </div>
        {accountControl}
      </div>
    );
  }

  const logsButton = showDebugButton && (
    <button className="ghost sidebar-utility-button sidebar-debug-button" type="button"
      onClick={onOpenDebug}
      aria-label={translateUi("Open debug log")}
      title={translateUi("Open debug log")}
    >
      <ScrollText size={14} aria-hidden />
    </button>
  );

  if (placement === "logs") {
    return logsButton ? <div className="sidebar-bottom-rail sidebar-logs-rail">{logsButton}</div> : null;
  }

  return (
    <div className="sidebar-bottom-rail">
      {usagePanel}
      <div className={`sidebar-bottom-actions${hasWorkspace ? "" : " is-compact"}`}>
        {hasWorkspace && accountControl}
        <div className="sidebar-utility-actions">
          <button className="ghost sidebar-labeled-button sidebar-utility-button sidebar-settings-button"
            type="button" onClick={onOpenSettings} aria-label={translateUi("Open settings")}
          >
            <Settings size={14} aria-hidden />
            <span>{translateUi("Settings")}</span>
          </button>
          {logsButton}
        </div>
      </div>
    </div>
  );
}
