// @vitest-environment jsdom

import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SidebarBottomRail } from "./SidebarBottomRail";

it("shows the plan, remaining limits and a zero balance in the desktop usage menu", () => {
  const onOpenUsage = vi.fn();
  render(
    <SidebarBottomRail
      placement="navigation"
      accountRateLimits={{
        primary: { usedPercent: 32, windowDurationMins: 300, resetsAt: null },
        secondary: { usedPercent: 21, windowDurationMins: 10080, resetsAt: null },
        credits: { hasCredits: false, balance: null, unlimited: false },
        planType: "plus",
      }}
      usageShowRemaining
      accountInfo={null}
      activeWorkspaceId={null}
      onOpenSettings={vi.fn()}
      onOpenUsage={onOpenUsage}
      onOpenDebug={vi.fn()}
      showDebugButton={false}
      accountSwitching={false}
      onSwitchAccount={vi.fn()}
      onCancelSwitchAccount={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Usage limits" }));
  const popup = within(screen.getByRole("dialog", { name: "Usage limits" }));
  expect(popup.getByText("Resource source: your Plus plan")).toBeTruthy();
  expect(popup.getByText("5-hour limit")).toBeTruthy();
  expect(popup.getByText("68% remaining")).toBeTruthy();
  expect(popup.getByText("Weekly limit")).toBeTruthy();
  expect(popup.getByText("79% remaining")).toBeTruthy();
  expect(popup.getByText("Credits")).toBeTruthy();
  expect(popup.getByText("0")).toBeTruthy();
  fireEvent.click(popup.getByRole("button", { name: "Manage usage" }));
  expect(onOpenUsage).toHaveBeenCalledOnce();
  expect(screen.queryByRole("dialog", { name: "Usage limits" })).toBeNull();
});
