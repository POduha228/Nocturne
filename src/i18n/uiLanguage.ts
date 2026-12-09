import { useSyncExternalStore } from "react";
import { russianUi } from "./russianUi";

export type UiLanguage = "en" | "ru";

const storageKey = "nocturne.uiLanguage";
const listeners = new Set<() => void>();

function getLanguage(): UiLanguage {
  return localStorage.getItem(storageKey) === "ru" ? "ru" : "en";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function initializeUiLanguage() {
  document.documentElement.lang = getLanguage();
}

export function setUiLanguage(language: UiLanguage) {
  localStorage.setItem(storageKey, language);
  initializeUiLanguage();
  listeners.forEach((listener) => listener());
}

export function useUiLanguage() {
  return useSyncExternalStore<UiLanguage>(subscribe, getLanguage, () => "en");
}

const translateEnglish = (text: string) => text;
const translateRussian = (text: string) =>
  Object.prototype.hasOwnProperty.call(russianUi, text) ? russianUi[text] : text;

export function useUiTranslation() {
  return useUiLanguage() === "ru" ? translateRussian : translateEnglish;
}
