import { useState } from "react";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import PanelLeft from "lucide-react/dist/esm/icons/panel-left";
import { useUiTranslation } from "@/i18n/uiLanguage";
import type { SidebarToggleProps } from "@/features/layout/components/SidebarToggleControls";
import { MenuTrigger, PopoverMenuItem, PopoverSurface } from "@/features/design-system/components/popover/PopoverPrimitives";
import { useMenuController } from "@app/hooks/useMenuController";

type DesktopWindowMenuProps = {
  sidebar: SidebarToggleProps;
  navigation?: {
    canGoBack: boolean;
    canGoForward: boolean;
    onGoBack: () => void;
    onGoForward: () => void;
  };
  onAddWorkspace: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onOpenAbout: () => void;
  onResetSidebarWidth?: () => void;
};

export function DesktopWindowMenu({
  sidebar,
  navigation,
  onAddWorkspace,
  onOpenSettings,
  onOpenShortcuts,
  onOpenAbout,
  onResetSidebarWidth,
}: DesktopWindowMenuProps) {
  const translate = useUiTranslation();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const controller = useMenuController({
    open: activeMenu !== null,
    onOpenChange: (open) => {
      if (!open) setActiveMenu(null);
    },
  });
  const sidebarLabel = sidebar.sidebarCollapsed ? "Show threads sidebar" : "Hide threads sidebar";
  const toggleSidebar = sidebar.sidebarCollapsed ? sidebar.onExpandSidebar : sidebar.onCollapseSidebar;
  const menus = [
    { label: "File", items: [
      { label: "Add workspaces", action: onAddWorkspace },
      { label: "Settings", action: onOpenSettings },
    ] },
    { label: "Edit", items: [
      { label: "Undo", action: () => document.execCommand("undo") },
      { label: "Redo", action: () => document.execCommand("redo") },
      { label: "Select all", action: () => document.execCommand("selectAll") },
    ] },
    { label: "View", items: [
      { label: sidebarLabel, action: toggleSidebar },
      ...(onResetSidebarWidth ? [{ label: "Reset sidebar width", action: onResetSidebarWidth }] : []),
      { label: sidebar.rightPanelCollapsed ? "Show git sidebar" : "Hide git sidebar",
        action: sidebar.rightPanelCollapsed ? sidebar.onExpandRightPanel : sidebar.onCollapseRightPanel },
    ] },
    { label: "Help", items: [
      { label: "Shortcuts", action: onOpenShortcuts },
      { label: "About", action: onOpenAbout },
    ] },
  ];

  return (
    <div className="desktop-window-menu" data-tauri-drag-region="false" ref={controller.containerRef}>
      <button type="button" className="desktop-window-menu-toggle" onClick={toggleSidebar}
        aria-label={translate(sidebarLabel)} title={translate(sidebarLabel)}>
        <PanelLeft size={14} aria-hidden />
      </button>
      {navigation && (
        <div className="desktop-window-history">
          <button type="button" className="desktop-window-menu-toggle" disabled={!navigation.canGoBack}
            onClick={navigation.onGoBack} aria-label={translate("Back")} title={translate("Back")}>
            <ChevronLeft size={14} aria-hidden />
          </button>
          <button type="button" className="desktop-window-menu-toggle" disabled={!navigation.canGoForward}
            onClick={navigation.onGoForward} aria-label={translate("Forward")} title={translate("Forward")}>
            <ChevronRight size={14} aria-hidden />
          </button>
        </div>
      )}
      {menus.map(({ label, items }) => {
        const translationKey = `${label} menu`;
        const translatedLabel = translate(translationKey);
        const menuLabel = translatedLabel === translationKey ? label : translatedLabel;
        return (
        <div className="desktop-window-menu-group" key={label}>
          <MenuTrigger isOpen={activeMenu === label} popupRole="dialog"
            className="desktop-window-menu-trigger"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setActiveMenu(activeMenu === label ? null : label)}>
            {menuLabel}
          </MenuTrigger>
          {activeMenu === label && (
            <PopoverSurface className="desktop-window-menu-popup" role="dialog" aria-label={menuLabel}>
              {items.map((item) => (
                <PopoverMenuItem key={item.label} onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    controller.close();
                    item.action();
                  }}>
                  {translate(item.label)}
                </PopoverMenuItem>
              ))}
            </PopoverSurface>
          )}
        </div>
        );
      })}
    </div>
  );
}
