// @vitest-environment jsdom

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DesktopWindowMenu } from "./DesktopWindowMenu";

describe("DesktopWindowMenu", () => {
  it("switches menus, invokes actions and dismisses on Escape", () => {
    const openAbout = vi.fn();
    const collapseSidebar = vi.fn();
    render(
      <DesktopWindowMenu
        sidebar={{
          isCompact: false,
          sidebarCollapsed: false,
          rightPanelCollapsed: false,
          onCollapseSidebar: collapseSidebar,
          onExpandSidebar: vi.fn(),
          onCollapseRightPanel: vi.fn(),
          onExpandRightPanel: vi.fn(),
        }}
        onAddWorkspace={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenShortcuts={vi.fn()}
        onOpenAbout={openAbout}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "File" }));
    expect(screen.getByRole("dialog", { name: "File" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    expect(screen.queryByRole("dialog", { name: "File" })).toBeNull();
    fireEvent.click(within(screen.getByRole("dialog", { name: "Help" })).getByText("About"));
    expect(openAbout).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "View" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hide threads sidebar" }));
    expect(collapseSidebar).toHaveBeenCalledOnce();
  });
});
