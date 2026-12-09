import { useUiTranslation } from "@/i18n/uiLanguage";
import { useEffect, useState } from "react";
import { getAppBuildType, type AppBuildType } from "@services/tauri";
import { SettingsSection } from "@/features/design-system/components/settings/SettingsPrimitives";

export function SettingsAboutSection() {
  const translateUi = useUiTranslation();
  const [appBuildType, setAppBuildType] = useState<AppBuildType | "unknown">("unknown");
  useEffect(() => {
    let active = true;
    const loadBuildType = async () => {
      try {
        const value = await getAppBuildType();
        if (active) {
          setAppBuildType(value);
        }
      } catch {
        if (active) {
          setAppBuildType("unknown");
        }
      }
    };
    void loadBuildType();
    return () => {
      active = false;
    };
  }, []);

  const buildDateValue = __APP_BUILD_DATE__.trim();
  const parsedBuildDate = Date.parse(buildDateValue);
  const buildDateLabel = Number.isNaN(parsedBuildDate)
    ? buildDateValue || "unknown"
    : new Date(parsedBuildDate).toLocaleString();

  return (
    <SettingsSection title={translateUi("About")} subtitle={translateUi("App version and build metadata.")}>
      <div className="settings-field">
        <div className="settings-help">
          {translateUi("Version:")}{" "} <code>{__APP_VERSION__}</code>
        </div>
        <div className="settings-help">
          {translateUi("Build type:")}{" "} <code>{appBuildType}</code>
        </div>
        <div className="settings-help">
          {translateUi("Branch:")}{" "} <code>{__APP_GIT_BRANCH__ || "unknown"}</code>
        </div>
        <div className="settings-help">
          {translateUi("Commit:")}{" "} <code>{__APP_COMMIT_HASH__ || "unknown"}</code>
        </div>
        <div className="settings-help">
          {translateUi("Build date:")}{" "} <code>{buildDateLabel}</code>
        </div>
      </div>
    </SettingsSection>
  );
}
