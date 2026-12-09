// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import {
  initializeUiLanguage,
  setUiLanguage,
  useUiTranslation,
} from "./uiLanguage";

afterEach(() => {
  setUiLanguage("en");
  localStorage.removeItem("nocturne.uiLanguage");
});

it("switches immediately, restores Russian on startup, and falls back to English", () => {
  const { result, unmount } = renderHook(useUiTranslation);
  expect(result.current("Settings")).toBe("Settings");

  act(() => setUiLanguage("ru"));
  expect(result.current("Settings")).toBe("Настройки");
  expect(result.current("Untranslated label")).toBe("Untranslated label");
  unmount();

  document.documentElement.lang = "en";
  initializeUiLanguage();
  expect(document.documentElement.lang).toBe("ru");
  const restored = renderHook(useUiTranslation);
  expect(restored.result.current("Settings")).toBe("Настройки");

  act(() => setUiLanguage("en"));
  expect(restored.result.current("Settings")).toBe("Settings");
});
