import { useId, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, Check, ChevronRight, Zap } from "lucide-react";
import { useUiTranslation } from "@/i18n/uiLanguage";
import { useMenuController } from "../../app/hooks/useMenuController";
import { MenuTrigger, PopoverMenuItem, PopoverSurface } from "../../design-system/components/popover/PopoverPrimitives";

type ComposerModelPickerProps = {
  models: { id: string; displayName: string; model: string }[];
  selectedModelId: string | null;
  onSelectModel: (id: string) => void;
  reasoningOptions: string[];
  selectedEffort: string | null;
  onSelectEffort: (effort: string) => void;
  reasoningSupported: boolean;
  disabled: boolean;
  fast: boolean;
};

export function ComposerModelPicker({
  models,
  selectedModelId,
  onSelectModel,
  reasoningOptions,
  selectedEffort,
  onSelectEffort,
  reasoningSupported,
  disabled,
  fast,
}: ComposerModelPickerProps) {
  const translateUi = useUiTranslation();
  const [choosingModel, setChoosingModel] = useState(false);
  const modelButtonRef = useRef<HTMLButtonElement>(null);
  const picker = useMenuController({
    onDismiss: () => setChoosingModel(false),
  });
  const effortInputId = useId();
  const selectedModel = models.find(({ id }) => id === selectedModelId);
  const modelLabel = selectedModel?.displayName || selectedModel?.model || translateUi("No models");
  const effortIndex = reasoningOptions.indexOf(selectedEffort ?? "");
  const activeIndex = Math.max(0, effortIndex);
  const lastIndex = reasoningOptions.length - 1;
  const effortLabel = translateUi(effortIndex < 0 ? "Default" : reasoningOptions[activeIndex]);
  const canChooseEffort = reasoningSupported && lastIndex > 0;
  const progress = lastIndex > 0 ? activeIndex / lastIndex : 0;
  const effortStyle = { "--effort-progress": progress } as CSSProperties;
  const effortTone = reasoningSupported && effortIndex >= 0 ? reasoningOptions[effortIndex] : undefined;
  const showSparks = effortTone === "max" || effortTone === "ultra";

  return (
    <div className="composer-model-picker" ref={picker.containerRef} data-effort={effortTone}>
      <MenuTrigger
        isOpen={picker.isOpen}
        popupRole="dialog"
        className="composer-model-trigger"
        disabled={disabled || models.length === 0}
        onClick={() => {
          setChoosingModel(false);
          picker.toggle();
        }}
        aria-label={`${translateUi("Model and reasoning")}: ${modelLabel}${reasoningSupported ? `, ${effortLabel}` : ""}`}
      >
        {fast && (
          <Zap size={14} role="img" aria-label={translateUi("Fast mode enabled")} />
        )}
        <span className="composer-model-trigger-name">{modelLabel}</span>
        {reasoningSupported && <span className="composer-model-trigger-effort">{effortLabel}</span>}
      </MenuTrigger>
      {picker.isOpen && (
        <PopoverSurface
          className="composer-model-popover"
          role="dialog"
          aria-label={translateUi("Model and reasoning")}
          onKeyDown={(event) => {
            if (event.key === "Escape" && choosingModel) {
              event.stopPropagation();
              setChoosingModel(false);
              requestAnimationFrame(() => modelButtonRef.current?.focus());
            }
          }}
        >
          {choosingModel ? (
            <div className="composer-model-page" key="models">
              <button type="button" className="composer-model-back" autoFocus
                onClick={() => {
                  setChoosingModel(false);
                  requestAnimationFrame(() => modelButtonRef.current?.focus());
                }}
              >
                <ArrowLeft size={14} aria-hidden />
                {translateUi("Model")}
              </button>
              <div className="composer-model-options" role="group" aria-label={translateUi("Model")}>
                {models.map((model) => (
                  <PopoverMenuItem
                    key={model.id}
                    className="composer-model-option"
                    active={selectedModelId === model.id}
                    aria-pressed={selectedModelId === model.id}
                    disabled={disabled}
                    onClick={() => {
                      onSelectModel(model.id);
                      setChoosingModel(false);
                      requestAnimationFrame(() => modelButtonRef.current?.focus());
                    }}
                  >
                    {model.displayName || model.model}
                    {selectedModelId === model.id && <Check size={14} aria-hidden />}
                  </PopoverMenuItem>
                ))}
              </div>
            </div>
          ) : (
            <div className="composer-model-page composer-effort-page" key="effort">
              <div className="composer-effort-header">
                <Zap size={14} aria-hidden />
                <label htmlFor={canChooseEffort ? effortInputId : undefined}>{translateUi("Reasoning effort")}</label>
                {reasoningSupported && <output htmlFor={canChooseEffort ? effortInputId : undefined}>{effortLabel}</output>}
              </div>
              <button ref={modelButtonRef} type="button" className="composer-model-choice"
                disabled={disabled} onClick={() => setChoosingModel(true)}
                aria-label={`${translateUi("Model")}: ${modelLabel}`}
              >
                <span>{modelLabel}</span>
                <ChevronRight size={14} aria-hidden />
              </button>
              {canChooseEffort ? (
                <div className="composer-effort-control" style={effortStyle}>
                  <input
                    type="range"
                    id={effortInputId}
                    min={0}
                    max={lastIndex}
                    step={1}
                    value={activeIndex}
                    aria-valuetext={effortLabel}
                    disabled={disabled}
                    onChange={(event) => onSelectEffort(reasoningOptions[event.target.valueAsNumber])}
                  />
                  <div className="composer-effort-track" aria-hidden>
                    <div className="composer-effort-fill">
                      <div className="composer-effort-ripple" key={effortTone}>
                        {showSparks && <span className="composer-effort-sparks"><i /><i /><i /><i /></span>}
                      </div>
                    </div>
                    <div className="composer-effort-positions">
                      <div className="composer-effort-stops">
                        {reasoningOptions.map((effort) => <span key={effort} />)}
                      </div>
                      <span className="composer-effort-thumb">
                        <span className="composer-effort-pulse" key={effortTone} />
                      </span>
                    </div>
                  </div>
                </div>
              ) : !reasoningSupported && (
                <p className="composer-effort-note">{translateUi("This model does not offer reasoning levels.")}</p>
              )}
            </div>
          )}
        </PopoverSurface>
      )}
    </div>
  );
}
