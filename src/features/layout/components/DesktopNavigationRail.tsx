import House from "lucide-react/dist/esm/icons/house";
import Settings from "lucide-react/dist/esm/icons/settings";
import { useUiTranslation } from "@/i18n/uiLanguage";
import type { ReactNode } from "react";

type DesktopNavigationRailProps = {
  onOpenHome: () => void;
  isHome: boolean;
  onOpenSettings: () => void;
  footer: ReactNode;
};

export function DesktopNavigationRail({
  onOpenHome,
  isHome,
  onOpenSettings,
  footer,
}: DesktopNavigationRailProps) {
  const translateUi = useUiTranslation();

  return (
    <nav className="desktop-navigation-rail" aria-label={translateUi("Quick actions")}>
      <button
        type="button"
        className="icon-button desktop-navigation-button"
        onClick={onOpenHome}
        aria-current={isHome ? "page" : undefined}
        aria-label={translateUi("Home")}
        title={translateUi("Home")}
      >
        <House aria-hidden />
      </button>
      <button
        type="button"
        className="icon-button desktop-navigation-button desktop-navigation-settings"
        onClick={onOpenSettings}
        aria-label={translateUi("Open settings")}
        title={translateUi("Settings")}
      >
        <Settings aria-hidden />
      </button>
      {footer}
    </nav>
  );
}
