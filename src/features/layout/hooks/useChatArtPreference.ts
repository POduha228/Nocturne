import { useSyncExternalStore } from "react";
import { STORED_CHAT_ART_IMAGE } from "./chatArtImageStorage";

export const CHAT_ART_EFFECTS = ["none", "wave", "matrix", "phantom"] as const;
export type ChatArtEffect = (typeof CHAT_ART_EFFECTS)[number];
export type ChatArtPreset = "classic" | "abyss" | "abyss-still" | "custom";
export const DEFAULT_CHAT_ART = {
  scale: 100,
  preset: "classic" as ChatArtPreset,
  brightness: 34,
  effect: "wave" as ChatArtEffect,
  syncColors: true,
  foreground: "#D6CFCA",
  background: "#171719",
  artText: "",
  artImage: "",
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
};
type ChatArtPreference = typeof DEFAULT_CHAT_ART;
const STORAGE_KEY = "nocturne.chatArt";
const CHANGE_EVENT = "nocturne:chat-art";
const DEFAULT_SNAPSHOT = JSON.stringify(DEFAULT_CHAT_ART);
let inMemory: string | undefined;

function snapshot() {
  try {
    return inMemory ?? window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SNAPSHOT;
  } catch {
    return inMemory ?? DEFAULT_SNAPSHOT;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function bounded(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value)) : fallback;
}

function validColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

export function useChatArtPreference(): ChatArtPreference {
  const raw = useSyncExternalStore(subscribe, snapshot, () => DEFAULT_SNAPSHOT);
  try {
    const saved: (Partial<ChatArtPreference> & { animate?: boolean }) | null = JSON.parse(raw);
    return {
      preset: saved?.preset === "classic" || saved?.preset === "abyss" ||
        saved?.preset === "abyss-still" || saved?.preset === "custom"
        ? saved.preset : saved?.artImage || saved?.artText ? "custom" : "classic",
      scale: bounded(saved?.scale, 100, 150, DEFAULT_CHAT_ART.scale),
      brightness: bounded(saved?.brightness, 0, 60, DEFAULT_CHAT_ART.brightness),
      effect: saved?.effect && CHAT_ART_EFFECTS.includes(saved.effect)
        ? saved.effect : saved?.animate === false ? "none" : DEFAULT_CHAT_ART.effect,
      syncColors: typeof saved?.syncColors === "boolean" ? saved.syncColors : DEFAULT_CHAT_ART.syncColors,
      foreground: validColor(saved?.foreground, DEFAULT_CHAT_ART.foreground),
      background: validColor(saved?.background, DEFAULT_CHAT_ART.background),
      artText: typeof saved?.artText === "string" ? saved.artText : "",
      artImage: typeof saved?.artImage === "string" && (saved.artImage === STORED_CHAT_ART_IMAGE ||
        /^data:image\/png;base64,[a-z\d+/=]+$/i.test(saved.artImage))
        ? saved.artImage : "",
      offsetX: bounded(saved?.offsetX, -50, 50, 0),
      offsetY: bounded(saved?.offsetY, -50, 50, 0),
      rotation: bounded(saved?.rotation, -180, 180, 0),
    };
  } catch {
    return DEFAULT_CHAT_ART;
  }
}

export function saveChatArtPreference(preference: ChatArtPreference) {
  const data = JSON.stringify(preference);
  let persisted = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, data);
    inMemory = undefined;
  } catch {
    inMemory = data;
    persisted = false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return persisted;
}
