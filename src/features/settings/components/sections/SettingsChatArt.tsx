import { useId, useState } from "react";
import Check from "lucide-react/dist/esm/icons/check";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";
import { useUiTranslation } from "@/i18n/uiLanguage";
import { saveChatArtImage, STORED_CHAT_ART_IMAGE } from "@/features/layout/hooks/chatArtImageStorage";
import {
  CHAT_ART_EFFECTS,
  type ChatArtEffect,
  type ChatArtPreset,
  DEFAULT_CHAT_ART,
  saveChatArtPreference,
  useChatArtPreference,
} from "@/features/layout/hooks/useChatArtPreference";
import { ColorPicker } from "./SettingsColorControls";
import { useMenuController } from "@app/hooks/useMenuController";
import { MenuTrigger, PopoverMenuItem, PopoverSurface } from "@/features/design-system/components/popover/PopoverPrimitives";

const effectLabels: Record<ChatArtEffect, string> = {
  none: "No background effect", wave: "Light wave", matrix: "Matrix rain", phantom: "Phantom symbols",
};
const presetLabels: Record<ChatArtPreset, string> = {
  abyss: "The Abyss", classic: "Classic ASCII",
  "abyss-still": "The Abyss — still frame", custom: "My artwork",
};

export function SettingsChatArt() {
  const t = useUiTranslation();
  const art = useChatArtPreference();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const effects = useMenuController();
  const placement = useMenuController();
  const catalog = useMenuController({ closeOnEscape: false });
  const [fileError, setFileError] = useState("");
  const [importing, setImporting] = useState(false);

  function presetItem(preset: ChatArtPreset) {
    const selected = preset === art.preset;
    return <PopoverMenuItem className="settings-art-catalog-item" aria-pressed={selected}
      active={selected} onClick={() => {
        saveChatArtPreference({ ...art, preset });
        catalog.close();
        catalog.containerRef.current?.querySelector("button")?.focus();
      }}>
      {t(presetLabels[preset])}
      {selected && <Check size={14} aria-hidden />}
    </PopoverMenuItem>;
  }

  return (
    <section className="settings-chat-art" data-open={open}>
      <button type="button" className="settings-chat-art-trigger" aria-expanded={open}
        aria-controls={panelId} onClick={() => { catalog.close(); effects.close(); placement.close(); setOpen(!open); }}>
        <span aria-hidden>›</span>{t("ASCII chat background")}
      </button>
      <div id={panelId} className="settings-chat-art-disclosure" inert={!open}>
        <div className="settings-chat-art-clip">
      <div className="settings-chat-art-controls">
        <div className="settings-appearance-color">
          <span>{t("Background catalog")}</span>
          <div className="settings-theme-picker settings-art-catalog" ref={catalog.containerRef}
            onKeyDown={(event) => {
              if (!catalog.isOpen || event.key !== "Escape") return;
              event.preventDefault();
              event.stopPropagation();
              catalog.close();
              catalog.containerRef.current?.querySelector("button")?.focus();
            }}>
            <MenuTrigger isOpen={catalog.isOpen} popupRole="dialog"
              className="settings-theme-trigger" onClick={catalog.toggle}
              aria-controls={catalog.isOpen ? `${panelId}-catalog` : undefined}
              aria-label={`${t("Background catalog")}: ${t(presetLabels[art.preset])}`}>
              <span>{t(presetLabels[art.preset])}</span><ChevronDown size={14} aria-hidden />
            </MenuTrigger>
            {catalog.isOpen && <PopoverSurface role="dialog" id={`${panelId}-catalog`}
              aria-label={t("Background catalog")} className="settings-theme-popup settings-chat-art-effects">
              <div role="group" aria-labelledby={`${panelId}-animated`}>
                <div className="settings-theme-group-label" id={`${panelId}-animated`}>{t("Animated backgrounds")}</div>
                {presetItem("abyss")}
              </div>
              <div role="group" aria-labelledby={`${panelId}-static`}>
                <div className="settings-theme-group-label" id={`${panelId}-static`}>{t("Static backgrounds")}</div>
                {presetItem("classic")}
                {presetItem("abyss-still")}
              </div>
              {(art.artText || art.artImage) && <div className="settings-art-catalog-custom">{presetItem("custom")}</div>}
            </PopoverSurface>}
          </div>
        </div>
        <div className="settings-appearance-color">
          <label htmlFor={`${panelId}-file`}>{t("Upload art (.txt or .png)")}</label>
          <input id={`${panelId}-file`} type="file" accept=".txt,.png" disabled={importing} onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            setFileError("");
            setImporting(true);
            try {
              const isPng = /\.png$/i.test(file.name);
              if (!isPng && !/\.txt$/i.test(file.name)) throw new Error();
              if (file.size > (isPng ? 4 * 1024 * 1024 : 70 * 1024)) throw new Error();
              const bytes = new Uint8Array(await file.arrayBuffer());
              if (isPng && ![137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) throw new Error();
              const artImage = isPng ? STORED_CHAT_ART_IMAGE : "";
              const artText = isPng ? "" : new TextDecoder().decode(bytes).replace(/\r\n?/g, "\n");
              if (!isPng && (!artText.trim() || /[^\x20-\x7e\n]/.test(artText))) throw new Error();
              if (isPng) {
                try {
                  await saveChatArtImage(new Blob([bytes], { type: "image/png" }));
                } catch {
                  setFileError(t("Could not save the PNG."));
                  return;
                }
              }
              if (!saveChatArtPreference({ ...art, preset: "custom", artImage, artText })) setFileError(t("Art is available until the app closes."));
            } catch {
              setFileError(t("Choose a PNG up to 4 MB or an ASCII text file up to 70 KB."));
            } finally {
              setImporting(false);
            }
          }} />
        </div>
        {fileError && <p role="status">{fileError}</p>}
        {(art.preset === "classic" || art.preset === "custom") && <div className="settings-theme-picker" ref={placement.containerRef}>
          <MenuTrigger isOpen={placement.isOpen} popupRole="dialog"
            className="settings-theme-trigger" onClick={placement.toggle}>{t("Art placement")}</MenuTrigger>
          {placement.isOpen && <PopoverSurface role="dialog" aria-label={t("Art placement")}
            className="settings-theme-popup settings-chat-art-effects settings-chat-art-controls">
            {([["offsetX", "Horizontal position", -50, 50], ["offsetY", "Vertical position", -50, 50],
              ["rotation", "Rotation", -180, 180], ["scale", "Art scale", 100, 150]] as const)
              .map(([key, label, min, max]) => (
                <label key={key}>
                  <span>{t(label)}</span>
                  <input type="range" min={min} max={max} value={art[key]}
                    onChange={(event) => saveChatArtPreference({ ...art, [key]: event.currentTarget.valueAsNumber })} />
                  <span>{art[key]}{key === "rotation" ? "°" : "%"}</span>
                </label>
              ))}
          </PopoverSurface>}
        </div>}
        <label>
          <span>{t("Art brightness")}</span>
          <input type="range" min={0} max={60} value={art.brightness}
            onChange={(event) => saveChatArtPreference({ ...art, brightness: event.currentTarget.valueAsNumber })} />
          <span>{art.brightness}%</span>
        </label>
        {art.preset === "custom" && !art.artImage && <div className="settings-appearance-color">
          <span>{t("Background effect")}</span>
          <div className="settings-theme-picker" ref={effects.containerRef}>
            <MenuTrigger isOpen={effects.isOpen} popupRole="dialog"
              className="settings-theme-trigger" onClick={effects.toggle}
              aria-label={`${t("Background effect")}: ${t(effectLabels[art.effect])}`}>
              {t(effectLabels[art.effect])}<span aria-hidden>⌄</span>
            </MenuTrigger>
            {effects.isOpen && <PopoverSurface role="dialog" aria-label={t("Background effect")}
              className="settings-theme-popup settings-chat-art-effects">
              {CHAT_ART_EFFECTS.map((effect) => (
                <PopoverMenuItem key={effect} active={effect === art.effect}
                  aria-pressed={effect === art.effect} onClick={() => {
                    saveChatArtPreference({ ...art, effect });
                    effects.close();
                    effects.containerRef.current?.querySelector("button")?.focus();
                  }}>{t(effectLabels[effect])}</PopoverMenuItem>
              ))}
            </PopoverSurface>}
          </div>
        </div>}
        <label>
          <span>{t("Sync background colors with theme")}</span>
          <input type="checkbox" role="switch" checked={art.syncColors}
            onChange={(event) => saveChatArtPreference({ ...art, syncColors: event.currentTarget.checked })} />
        </label>
        {!art.syncColors && (
          <div className="settings-chat-art-colors">
            {([["foreground", "ASCII symbol color"], ["background", "ASCII backdrop color"]] as const)
              .map(([key, label]) => (
                <div className="settings-appearance-color" key={key}>
                  <span>{t(label)}</span>
                  <ColorPicker value={art[key]} label={t(label)}
                    onCommit={(value) => saveChatArtPreference({ ...art, [key]: value })} />
                </div>
              ))}
          </div>
        )}
        <button type="button" className="ghost settings-button-compact"
          onClick={() => saveChatArtPreference(DEFAULT_CHAT_ART)}>{t("Reset background settings")}</button>
      </div>
        </div>
      </div>
    </section>
  );
}
