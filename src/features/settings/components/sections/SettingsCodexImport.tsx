import { useEffect, useRef, useState } from "react";
import type { AppSettings } from "@/types";
import { useUiTranslation } from "@/i18n/uiLanguage";
import { readLocalCodexImport } from "@/services/tauri";
import { parseCodexSettingsImport, parseDetectedCodexSettings } from "@/utils/codexSettingsImport";
import { applyImportedLayout, readLayoutImport, snapshotImportedLayout } from "@/utils/codexLayoutImport";

const BACKUP_KEY = "nocturne.codexImportBackup";
type Backup = {
  settings: Partial<AppSettings>;
  layout: ReturnType<typeof snapshotImportedLayout>;
};

export function SettingsCodexImport({ appSettings, onUpdateAppSettings }: {
  appSettings: AppSettings;
  onUpdateAppSettings: (next: AppSettings, syncCodexConfig?: boolean) => Promise<void>;
}) {
  const t = useUiTranslation();
  const [preview, setPreview] = useState<Partial<AppSettings> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const [imported, setImported] = useState(false);
  const [animated, setAnimated] = useState(false);
  const [canRestore, setCanRestore] = useState(() => Boolean(localStorage.getItem(BACKUP_KEY)));
  const currentSettings = useRef(appSettings);
  useEffect(() => { currentSettings.current = appSettings; }, [appSettings]);
  const labels: Partial<Record<keyof AppSettings, string>> = {
    theme: "Theme",
    uiFontFamily: "UI font family",
    codeFontFamily: "Code font family",
    lastComposerModelId: "Model",
    lastComposerReasoningEffort: "Reasoning effort",
  };

  async function importFromCodex() {
    setSaving(true);
    setError(null);
    setPreview(null);
    setImported(false);
    setAnimated(false);
    try {
      const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
      const source = await readLocalCodexImport(systemDark);
      if (source === null) {
        setError("Codex configuration was not found on this computer.");
        return;
      }
      const patch = parseDetectedCodexSettings(source);
      const layout = readLayoutImport(source);
      if (!Object.keys(patch).length && !Object.keys(layout).length) {
        setError("No supported settings were found in Codex.");
        return;
      }
      const current = currentSettings.current;
      try {
        const previousLayout = snapshotImportedLayout(layout);
        const changedKeys = (Object.keys(patch) as Array<keyof AppSettings>).filter((key) =>
          key === "appearanceColors"
            ? Object.entries(patch.appearanceColors ?? {}).some(([color, value]) =>
              current.appearanceColors?.[color as keyof NonNullable<AppSettings["appearanceColors"]>] !== value)
            : current[key] !== patch[key]);
        const layoutChanges = Object.entries(layout).filter(([key, value]) => previousLayout[key] !== String(value));
        if (changedKeys.length || layoutChanges.length) {
          const backup: Backup = {
            settings: Object.fromEntries(changedKeys.map((key) => [
              key, key === "appearanceColors" ? current.appearanceColors ?? {} : current[key],
            ])),
            layout: Object.fromEntries(layoutChanges.map(([key]) => [key, previousLayout[key]])),
          };
          localStorage.setItem(BACKUP_KEY, JSON.stringify(backup));
          setCanRestore(true);
        }
        await onUpdateAppSettings({
          ...current,
          ...patch,
          appearanceColors: { ...current.appearanceColors, ...patch.appearanceColors },
        }, false);
        applyImportedLayout(layout);
        setAnimated(!canRestore || changedKeys.length + layoutChanges.length >= 3);
        setImported(true);
      } catch {
        setError("Could not save imported settings.");
      }
    } catch {
      setError("Could not read Codex configuration.");
    } finally {
      setSaving(false);
    }
  }

  async function restoreImport() {
    setSaving(true);
    setImported(false);
    setError(null);
    try {
      const stored = localStorage.getItem(BACKUP_KEY);
      if (!stored) return;
      const backup: Backup = JSON.parse(stored);
      await onUpdateAppSettings({ ...currentSettings.current, ...backup.settings }, false);
      applyImportedLayout(backup.layout);
      localStorage.removeItem(BACKUP_KEY);
      setCanRestore(false);
    } catch {
      setError("Could not restore pre-import settings.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="settings-field">
    <div className="settings-field-label">{t("Import Codex settings")}</div>
    <button type="button" className="primary settings-button-compact" disabled={saving || reading}
      onClick={() => void importFromCodex()}>{t("Import from this computer")}</button>
    {imported && <p role="status" className={animated ? "settings-import-reveal" : undefined}>{t("Codex settings imported.")}</p>}
    {canRestore && <button type="button" className="ghost settings-button-compact" disabled={saving || reading}
      onClick={() => void restoreImport()}>{t("Undo last Codex import")}</button>}
    <details>
      <summary>{t("Import manually")}</summary>
    <p>{t("Choose a Codex settings file to preview supported values before applying them.")}</p>
    <textarea aria-label={t("Paste Codex settings")} placeholder="codex-theme-v1:…" value={pasted} disabled={saving || reading}
      onChange={(event) => { setPasted(event.target.value); setPreview(null); setError(null); }} />
    <button type="button" className="ghost settings-button-compact" disabled={saving || reading || !pasted.trim()} onClick={() => {
      setPreview(null); setError(null);
      try { setPreview(parseCodexSettingsImport(pasted)); } catch { setError("Could not import supported settings from this file."); }
    }}>{t("Preview pasted settings")}</button>
    <input aria-label={t("Choose a Codex settings file")} type="file" accept=".json,.toml,.txt,application/json,text/plain" disabled={saving || reading} onChange={async (event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      setPreview(null);
      setError(null);
      if (!file) return;
      setReading(true);
      try { setPreview(parseCodexSettingsImport(await file.text())); }
      catch { setError("Could not import supported settings from this file."); }
      finally { setReading(false); }
    }} />
    {preview && <div>
      <div>{t("Settings to apply")}</div>
      <ul>
        {Object.entries(preview.appearanceColors ?? {}).map(([key, value]) => (
          <li key={key}><strong>{t({ accent: "Accent color", background: "Background color", foreground: "Foreground color" }[key] ?? key)}</strong> {value}</li>
        ))}
        {Object.entries(labels).map(([key, label]) => {
          const value = preview[key as keyof AppSettings];
          return typeof value === "string" && <li key={key}><strong>{t(label)}</strong> {value}</li>;
        })}
      </ul>
      <button type="button" className="primary settings-button-compact" disabled={saving} onClick={async () => {
        setSaving(true);
        try {
          await onUpdateAppSettings({
            ...appSettings,
            ...preview,
            appearanceColors: { ...appSettings.appearanceColors, ...preview.appearanceColors },
          });
          setPreview(null);
          setError(null);
        }
        catch { setError("Could not save imported settings."); }
        finally { setSaving(false); }
      }}>{t("Apply imported settings")}</button>
    </div>}
    </details>
    {error && <p role="alert">{t(error)}</p>}
  </div>;
}

