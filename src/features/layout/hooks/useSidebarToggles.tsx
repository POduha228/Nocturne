import { useEffect, useState } from "react";
import { IMPORTED_LAYOUT_EVENT } from "@/utils/codexLayoutImport";

const SIDEBAR_COLLAPSED_KEY = "nocturne.sidebarCollapsed";
const RIGHT_PANEL_COLLAPSED_KEY = "nocturne.rightPanelCollapsed";

type UseSidebarTogglesOptions = {
  isCompact: boolean;
};

function readStoredBool(key: string, defaultValue = false) {
  if (typeof window === "undefined") {
    return defaultValue;
  }
  const storedValue = window.localStorage.getItem(key);
  return storedValue === null ? defaultValue : storedValue === "true";
}

export function useSidebarToggles({ isCompact }: UseSidebarTogglesOptions) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    readStoredBool(SIDEBAR_COLLAPSED_KEY),
  );
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(() =>
    readStoredBool(RIGHT_PANEL_COLLAPSED_KEY, true),
  );
  useEffect(() => {
    function reload(event: Event) {
      const fields = (event as CustomEvent).detail;
      if ("sidebarCollapsed" in fields) setSidebarCollapsed(readStoredBool(SIDEBAR_COLLAPSED_KEY));
      if ("rightPanelCollapsed" in fields) setRightPanelCollapsed(readStoredBool(RIGHT_PANEL_COLLAPSED_KEY, true));
    }
    window.addEventListener(IMPORTED_LAYOUT_EVENT, reload);
    return () => window.removeEventListener(IMPORTED_LAYOUT_EVENT, reload);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      SIDEBAR_COLLAPSED_KEY,
      String(sidebarCollapsed),
    );
  }, [sidebarCollapsed]);

  useEffect(() => {
    window.localStorage.setItem(
      RIGHT_PANEL_COLLAPSED_KEY,
      String(rightPanelCollapsed),
    );
  }, [rightPanelCollapsed]);

  const collapseSidebar = () => {
    if (!isCompact) {
      setSidebarCollapsed(true);
    }
  };

  const expandSidebar = () => {
    if (!isCompact) {
      setSidebarCollapsed(false);
    }
  };

  const collapseRightPanel = () => {
    if (!isCompact) {
      setRightPanelCollapsed(true);
    }
  };

  const expandRightPanel = () => {
    if (!isCompact) {
      setRightPanelCollapsed(false);
    }
  };

  return {
    sidebarCollapsed,
    rightPanelCollapsed,
    collapseSidebar,
    expandSidebar,
    collapseRightPanel,
    expandRightPanel,
  };
}
