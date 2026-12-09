// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { AppSettings } from "@/types";
import { SettingsAppearanceSection } from "./SettingsAppearanceSection";

const readLocalCodexImport = vi.hoisted(() => vi.fn());
vi.mock("@/services/tauri", () => ({ readLocalCodexImport }));

it("selects a built-in chat background from the grouped popup", () => {
  const view = render(<SettingsAppearanceSection appSettings={{ theme: "dark" } as AppSettings}
    onUpdateAppSettings={vi.fn()} />);
  try {
    fireEvent.click(view.getByRole("button", { name: "ASCII chat background" }));
    fireEvent.click(view.getByRole("button", { name: "Background catalog: Classic ASCII" }));
    const popup = within(view.getByRole("dialog", { name: "Background catalog" }));
    expect(within(popup.getByRole("group", { name: "Static backgrounds" }))
      .getByRole("button", { name: "Classic ASCII" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(within(popup.getByRole("group", { name: "Animated backgrounds" }))
      .getByRole("button", { name: "The Abyss" }));
    const trigger = view.getByRole("button", { name: "Background catalog: The Abyss" });
    expect(document.activeElement).toBe(trigger);
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(view.queryByRole("dialog", { name: "Background catalog" })).toBeNull();
  } finally {
    view.unmount();
    window.localStorage.removeItem("nocturne.chatArt");
  }
});

it("detects and applies Codex settings in one click", async () => {
  readLocalCodexImport.mockResolvedValueOnce({
    variant: "dark",
    theme: { surface: "#18181b", accent: "#00aaff" },
    model: "gpt-6.2-sol",
    reasoningEffort: "high",
  });
  const save = vi.fn(async () => {});
  const view = render(<SettingsAppearanceSection appSettings={{
    theme: "light",
    appearanceColors: { foreground: "#FFFFFF" },
  } as AppSettings} onUpdateAppSettings={save} />);
  fireEvent.click(view.getByRole("button", { name: "Import from this computer" }));
  await view.findByText("Codex settings imported.");
  expect(readLocalCodexImport).toHaveBeenLastCalledWith(false);
  expect(save).toHaveBeenCalledWith({
    theme: "dark",
    appearanceColors: { foreground: "#FFFFFF", background: "#18181B", accent: "#00AAFF" },
    lastComposerModelId: "gpt-6.2-sol",
    lastComposerReasoningEffort: "high",
  }, false);
  view.unmount();
});

it("keeps current settings when Codex has no local config", async () => {
  readLocalCodexImport.mockResolvedValueOnce(null);
  const save = vi.fn(async () => {});
  const view = render(<SettingsAppearanceSection appSettings={{ theme: "dark" } as AppSettings}
    onUpdateAppSettings={save} />);
  fireEvent.click(view.getByRole("button", { name: "Import from this computer" }));
  expect((await view.findByRole("alert")).textContent).toContain("Codex configuration was not found");
  expect(save).not.toHaveBeenCalled();
  view.unmount();
});

it("previews imported settings and preserves colors absent from the export", async () => {
  const save = vi.fn(async () => {});
  const view = render(<SettingsAppearanceSection appSettings={{
    theme: "dark",
    appearanceColors: { foreground: "#FFFFFF" },
  } as AppSettings} onUpdateAppSettings={save} />);
  fireEvent.click(view.getByText("Import manually"));
  const input = view.getByRole("textbox", { name: "Paste Codex settings" });
  fireEvent.change(input, { target: { value: 'codex-theme-v1:{"variant":"light","theme":{"accent":"#ff0022"}}' } });
  fireEvent.click(view.getByRole("button", { name: "Preview pasted settings" }));
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(view.getByRole("button", { name: "Apply imported settings" }));
  expect(save).toHaveBeenCalledWith({
    theme: "light",
    appearanceColors: { foreground: "#FFFFFF", accent: "#FF0022" },
  });
  await waitFor(() => expect(view.queryByRole("button", { name: "Apply imported settings" })).toBeNull());
  view.unmount();
});

it("changes theme and saves a color only after applying it", () => {
  const onUpdateAppSettings = vi.fn(async () => {});
  const view = render(<SettingsAppearanceSection appSettings={{
    theme: "dark",
    appearanceColors: { accent: "#FF0000", background: "#171719", foreground: "#E6DEC5" },
  } as AppSettings}
    onUpdateAppSettings={onUpdateAppSettings} />);

  fireEvent.click(screen.getByRole("button", { name: "Theme: Dark" }));
  expect(screen.getByRole("menuitemradio", { name: "Orbit" })).toBeTruthy();
  fireEvent.click(screen.getByRole("menuitemradio", { name: "Light" }));
  expect(onUpdateAppSettings).toHaveBeenLastCalledWith({
    theme: "light",
    appearanceColors: {},
  }, false);
  view.rerender(<SettingsAppearanceSection appSettings={{ theme: "light" } as AppSettings}
    onUpdateAppSettings={onUpdateAppSettings} />);
  expect(screen.getByRole("button", { name: "Accent color: #438DD0" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Background color: #F5F6F7" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Foreground color: #0E1118" })).toBeTruthy();
  view.rerender(<SettingsAppearanceSection appSettings={{ theme: "dim" } as AppSettings}
    onUpdateAppSettings={onUpdateAppSettings} />);
  expect(screen.getByRole("button", { name: "Background color: #22252C" })).toBeTruthy();
  onUpdateAppSettings.mockClear();

  const trigger = screen.getByRole("button", { name: /Accent color/ });
  fireEvent.click(trigger);
  fireEvent.change(screen.getByLabelText("HEX"), { target: { value: "#aa3333" } });
  fireEvent.mouseDown(screen.getByText("Choose the app theme and colors."));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onUpdateAppSettings).not.toHaveBeenCalled();

  fireEvent.click(trigger);
  fireEvent.keyDown(screen.getByLabelText("HEX"), { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.click(trigger);
  const picker = within(screen.getByRole("dialog", { name: "Accent color" }));
  fireEvent.change(picker.getByLabelText("HEX"), { target: { value: "#aa3333" } });
  fireEvent.click(picker.getByRole("button", { name: "Apply" }));
  expect(onUpdateAppSettings).toHaveBeenCalledWith(
    expect.objectContaining({ appearanceColors: { accent: "#AA3333" } }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});
