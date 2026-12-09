import { useId, useState, type CSSProperties, type PointerEvent } from "react";
import { useUiTranslation } from "@/i18n/uiLanguage";
import type { AppSettings } from "@/types";
import { useMenuController } from "@app/hooks/useMenuController";
import { useThemePalette } from "@/features/layout/hooks/useThemePalette";
import { MenuTrigger, PopoverSurface } from "@/features/design-system/components/popover/PopoverPrimitives";

type Props = {
  appSettings: AppSettings;
  onUpdateAppSettings: (next: AppSettings) => Promise<void>;
};

const isHex = (value: string) => /^#[\da-f]{6}$/i.test(value);
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function fromHex(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const delta = v - Math.min(r, g, b);
  const sector = delta === 0 ? 0 : v === r ? (g - b) / delta
    : v === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  return { h: Math.round((sector * 60 + 360) % 360), s: v ? delta / v : 0, v };
}

function toHex(h: number, s: number, v: number) {
  const channel = (offset: number) => {
    const position = (offset + h / 60) % 6;
    const level = v - v * s * Math.max(0, Math.min(position, 4 - position, 1));
    return Math.round(level * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase();
}

export function ColorPicker({ value, label, onCommit }: {
  value: string;
  label: string;
  onCommit: (value: string) => void;
}) {
  const translate = useUiTranslation();
  const menu = useMenuController();
  const fieldId = useId();
  const [hex, setHex] = useState(value.toUpperCase());
  const [color, setColor] = useState(() => fromHex(value));

  function pick(h: number, s: number, v: number) {
    setColor({ h, s, v });
    setHex(toHex(h, s, v));
  }

  function pickFromPointer(event: PointerEvent<HTMLDivElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    pick(color.h, clamp((event.clientX - left) / width), 1 - clamp((event.clientY - top) / height));
  }

  return (
    <div className="settings-color-picker" ref={menu.containerRef} onKeyDown={(event) => {
      if (event.key !== "Escape" || !menu.isOpen) return;
      event.preventDefault();
      event.stopPropagation();
      menu.close();
      menu.containerRef.current?.querySelector("button")?.focus();
    }}>
      <MenuTrigger isOpen={menu.isOpen} popupRole="dialog" className="settings-color-trigger"
        aria-label={`${label}: ${value.toUpperCase()}`}
        onClick={() => {
          setHex(value.toUpperCase());
          setColor(fromHex(value));
          menu.toggle();
        }}>
        <span className="settings-color-dot" style={{ backgroundColor: value }} />
        {value.toUpperCase()}
      </MenuTrigger>
      {menu.isOpen && (
        <PopoverSurface role="dialog" aria-label={label} className="settings-color-popup">
          <div className="settings-color-plane" aria-hidden
            style={{ "--picker-hue": `hsl(${color.h} 100% 50%)` } as CSSProperties}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              pickFromPointer(event);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) pickFromPointer(event);
            }}>
            <span style={{ left: `${color.s * 100}%`, top: `${(1 - color.v) * 100}%` }} />
          </div>
          <input type="range" min="0" max="359" value={color.h} className="settings-color-hue"
            aria-label={translate("Hue")} onChange={(event) => pick(event.currentTarget.valueAsNumber, color.s, color.v)} />
          <form className="settings-color-form" onSubmit={(event) => {
            event.preventDefault();
            if (!isHex(hex)) return;
            onCommit(hex);
            menu.close();
            menu.containerRef.current?.querySelector("button")?.focus();
          }}>
            <label htmlFor={fieldId}>HEX</label>
            <input id={fieldId} value={hex} maxLength={7} spellCheck={false} autoFocus
              onChange={(event) => {
                const next = event.currentTarget.value.toUpperCase();
                setHex(next);
                if (isHex(next)) setColor(fromHex(next));
              }} />
            <button type="submit" className="settings-color-confirm" disabled={!isHex(hex)}>{translate("Apply")}</button>
          </form>
        </PopoverSurface>
      )}
    </div>
  );
}

export function SettingsColorControls({ appSettings, onUpdateAppSettings }: Props) {
  const translate = useUiTranslation();
  const palette = useThemePalette(appSettings.theme);
  const colors = appSettings.appearanceColors ?? {};
  const fields = [
    { key: "accent", label: "Accent color", description: "Highlights and selected controls" },
    { key: "background", label: "Background color", description: "The background of the app content" },
    { key: "foreground", label: "Foreground color", description: "The primary text color" },
  ] as const;

  return (
    <div className="settings-appearance-colors">
      {fields.map(({ key, label, description }) => {
        const saved = colors[key];
        return (
          <div className="settings-appearance-color" key={key}>
            <div>
              <div className="settings-field-label">{translate(label)}</div>
              <div className="settings-help">{translate(description)}</div>
            </div>
            <ColorPicker value={saved && isHex(saved) ? saved : palette[key]} label={translate(label)}
              onCommit={(value) => void onUpdateAppSettings({
                ...appSettings,
                appearanceColors: { ...colors, [key]: value },
              })} />
          </div>
        );
      })}
      <button type="button" className="ghost settings-button-compact"
        disabled={!Object.keys(colors).length}
        onClick={() => void onUpdateAppSettings({ ...appSettings, appearanceColors: {} })}>
        {translate("Reset colors")}
      </button>
    </div>
  );
}
