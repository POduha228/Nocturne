import { useUiTranslation } from "@/i18n/uiLanguage";
import { SlidersHorizontal } from "lucide-react";
import { ComposerAccessMenu } from "./ComposerAccessMenu";
import { ComposerModelPicker } from "./ComposerModelPicker";
import { useMenuController } from "../../app/hooks/useMenuController";
import { MenuTrigger, PopoverSurface } from "../../design-system/components/popover/PopoverPrimitives";
import type { AccessMode, ServiceTier, ThreadTokenUsage } from "../../../types";
import type { CodexArgsOption } from "../../threads/utils/codexArgsProfiles";

type ComposerMetaBarProps = {
  inline?: boolean;
  disabled: boolean;
  collaborationModes: { id: string; label: string }[];
  selectedCollaborationModeId: string | null;
  onSelectCollaborationMode: (id: string | null) => void;
  models: { id: string; displayName: string; model: string }[];
  selectedModelId: string | null;
  onSelectModel: (id: string) => void;
  reasoningOptions: string[];
  selectedEffort: string | null;
  onSelectEffort: (effort: string) => void;
  selectedServiceTier: ServiceTier | null;
  reasoningSupported: boolean;
  accessMode: AccessMode;
  onSelectAccessMode: (mode: AccessMode) => void;
  codexArgsOptions?: CodexArgsOption[];
  selectedCodexArgsOverride?: string | null;
  onSelectCodexArgsOverride?: (value: string | null) => void;
  contextUsage?: ThreadTokenUsage | null;
};

export function ComposerMetaBar({
  inline = false,
  disabled,
  collaborationModes,
  selectedCollaborationModeId,
  onSelectCollaborationMode,
  models,
  selectedModelId,
  onSelectModel,
  reasoningOptions,
  selectedEffort,
  onSelectEffort,
  selectedServiceTier,
  reasoningSupported,
  accessMode,
  onSelectAccessMode,
  codexArgsOptions = [],
  selectedCodexArgsOverride = null,
  onSelectCodexArgsOverride,
  contextUsage = null,
}: ComposerMetaBarProps) {
  const translateUi = useUiTranslation();
  const extraOptions = useMenuController();
  const contextWindow = contextUsage?.modelContextWindow ?? null;
  const lastTokens = contextUsage?.last.totalTokens ?? 0;
  const totalTokens = contextUsage?.total.totalTokens ?? 0;
  const usedTokens = lastTokens > 0 ? lastTokens : totalTokens;
  const contextFreePercent =
    contextWindow && contextWindow > 0 && usedTokens > 0
      ? Math.max(
          0,
          100 -
            Math.min(Math.max((usedTokens / contextWindow) * 100, 0), 100),
        )
      : null;
  const contextUsedPercent = contextFreePercent === null
    ? null
    : 100 - contextFreePercent;
  const extraLabel = translateUi(contextUsedPercent === null ? "More composer options" : "Context usage");
  const planMode =
    collaborationModes.find((mode) => mode.id === "plan") ?? null;
  const defaultMode =
    collaborationModes.find((mode) => mode.id === "default") ?? null;
  const canUsePlanToggle =
    Boolean(planMode) &&
    collaborationModes.every(
      (mode) => mode.id === "default" || mode.id === "plan",
    );
  const planSelected = selectedCollaborationModeId === (planMode?.id ?? "");

  const collaborationControl = collaborationModes.length > 0 && (
  canUsePlanToggle ? (
    <div className="composer-select-wrap composer-plan-toggle-wrap">
      <label className="composer-plan-toggle" aria-label={translateUi("Plan mode")}>
        <input
          className="composer-plan-toggle-input"
          type="checkbox"
          checked={planSelected}
          disabled={disabled}
          onChange={(event) =>
            onSelectCollaborationMode(
              event.target.checked
                ? planMode?.id ?? "plan"
                : (defaultMode?.id ?? null),
            )
          }
        />
        <span className="composer-plan-toggle-icon" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="m6.5 7.5 1 1 2-2M6.5 12.5l1 1 2-2M6.5 17.5l1 1 2-2M11 7.5h7M11 12.5h7M11 17.5h7"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="composer-plan-toggle-label">
          {planMode?.label || "Plan"}
        </span>
      </label>
    </div>
  ) : (
    <div className="composer-select-wrap">
    <span className="composer-icon" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="m6.5 7.5 1 1 2-2M6.5 12.5l1 1 2-2M6.5 17.5l1 1 2-2M11 7.5h7M11 12.5h7M11 17.5h7"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
      <select
        className="composer-select composer-select--model composer-select--collab"
        aria-label={translateUi("Collaboration mode")}
        value={selectedCollaborationModeId ?? ""}
        onChange={(event) =>
          onSelectCollaborationMode(event.target.value || null)
        }
        disabled={disabled}
      >
        {collaborationModes.map((mode) => (
          <option key={mode.id} value={mode.id}>
            {mode.label || mode.id}
          </option>
        ))}
      </select>
    </div>
  )
);
  const profileControl = codexArgsOptions.length > 1 && onSelectCodexArgsOverride && (
  <div className="composer-select-wrap">
    <span className="composer-icon" aria-hidden>
      <SlidersHorizontal size={14} strokeWidth={1.8} />
    </span>
    <select
      className="composer-select composer-select--approval"
      aria-label={translateUi("Codex args profile")}
      disabled={disabled}
      value={selectedCodexArgsOverride ?? ""}
      onChange={(event) =>
        onSelectCodexArgsOverride(event.target.value || null)
      }
    >
      {codexArgsOptions.map((option) => (
        <option key={option.value || "default"} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

  const accessControl = (
    <ComposerAccessMenu
      accessMode={accessMode}
      disabled={disabled}
      onSelectAccessMode={onSelectAccessMode}
    />
  );

  return (
    <div className={`composer-bar${inline ? " composer-bar-inline" : ""}`}>
      <div className="composer-meta">
        {inline && accessControl}
        {inline && canUsePlanToggle && (
          <div className="composer-plan-phone-control">{collaborationControl}</div>
        )}
        {inline && planSelected && (
          <span className="composer-plan-status" role="status" title={translateUi("Planning mode is on")}>
            {translateUi("Plan mode")}
          </span>
        )}
        {inline && ((!canUsePlanToggle && collaborationControl) || profileControl || contextFreePercent !== null) && (
          <div className="composer-extra-options" ref={extraOptions.containerRef}>
            <MenuTrigger
              className="icon-button composer-extra-trigger"
              isOpen={extraOptions.isOpen}
              popupRole="dialog"
              onClick={extraOptions.toggle}
              title={extraLabel}
              aria-label={extraLabel}
            >
              {contextUsedPercent === null ? (
                <SlidersHorizontal size={14} aria-hidden />
              ) : (
                <svg className="composer-context-meter" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle className="composer-context-meter-track" cx="10" cy="10" r="7" />
                  <circle cx="10" cy="10" r="7" pathLength="100"
                    strokeDasharray={`${contextUsedPercent} 100`}
                  />
                </svg>
              )}
            </MenuTrigger>
            {extraOptions.isOpen && (
              <PopoverSurface className="composer-extra-popover" role="dialog" aria-label={extraLabel}>
                {!canUsePlanToggle && collaborationControl}
                {profileControl}
                {contextFreePercent !== null && (
                  <div className="composer-extra-context">
                    {translateUi("Context free")} {Math.round(contextFreePercent)}%
                  </div>
                )}
              </PopoverSurface>
            )}
          </div>
        )}
        {!inline && collaborationControl}
        <ComposerModelPicker
          models={models}
          selectedModelId={selectedModelId}
          onSelectModel={onSelectModel}
          reasoningOptions={reasoningOptions}
          selectedEffort={selectedEffort}
          onSelectEffort={onSelectEffort}
          reasoningSupported={reasoningSupported}
          disabled={disabled}
          fast={selectedServiceTier === "fast"}
        />
        {!inline && profileControl}
        {!inline && accessControl}
      </div>
      <div className="composer-context">
        <div
          className="composer-context-ring"
          data-tooltip={
            contextFreePercent === null
              ? "Context free --"
              : `Context free ${Math.round(contextFreePercent)}%`
          }
          aria-label={
            contextFreePercent === null
              ? "Context free --"
              : `Context free ${Math.round(contextFreePercent)}%`
          }
        >
          <svg className="composer-context-progress" viewBox="0 0 20 20" aria-hidden="true">
            <circle className="composer-context-track" cx="10" cy="10" r="9" />
            <circle cx="10" cy="10" r="9" pathLength="100"
              strokeDasharray={`${contextFreePercent ?? 0} 100`}
            />
          </svg>
          <span className="composer-context-value">●</span>
        </div>
      </div>
    </div>
  );
}
