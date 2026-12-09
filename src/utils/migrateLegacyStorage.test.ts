// @vitest-environment jsdom

import { afterEach, expect, it } from "vitest";
import { migrateLegacyStorage } from "./migrateLegacyStorage";

afterEach(() => localStorage.clear());

it("copies legacy preferences once without overriding Nocturne settings", () => {
  localStorage.setItem("codexMonitor.uiLanguage", "ru");
  localStorage.setItem("codexmonitor.sidebarWidth", "280");
  localStorage.setItem("codexmonitor.chatArt", "old art");
  localStorage.setItem("nocturne.chatArt", "new art");
  localStorage.setItem("unrelated", "value");

  migrateLegacyStorage();

  expect(localStorage.getItem("nocturne.uiLanguage")).toBe("ru");
  expect(localStorage.getItem("nocturne.sidebarWidth")).toBe("280");
  expect(localStorage.getItem("nocturne.chatArt")).toBe("new art");
  expect(localStorage.getItem("nocturne.unrelated")).toBeNull();

  localStorage.removeItem("nocturne.sidebarWidth");
  migrateLegacyStorage();
  expect(localStorage.getItem("nocturne.sidebarWidth")).toBeNull();
});
