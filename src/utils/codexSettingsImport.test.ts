import { describe, expect, it } from "vitest";
import { parseCodexSettingsImport } from "./codexSettingsImport";

describe("Codex settings import", () => {
  it("maps a desktop theme export to the app theme, colors, and fonts", () => {
    const source = `codex-theme-v1:{"variant":"dark","theme":{"accent":"#ff0022","surface":"#171719","ink":"#e6e6e6","fonts":{"code":"Fira Code"},"opaqueWindows":true}}`;
    expect(parseCodexSettingsImport(source)).toEqual({
      theme: "dark",
      appearanceColors: { accent: "#FF0022", background: "#171719", foreground: "#E6E6E6" },
      codeFontFamily: expect.stringMatching(/^"Fira Code", /),
    });
  });

  it("reads defaults for new chats without taking values from profiles or comments", () => {
    const source = [
      'model = "gpt-6.1-sol" # global default',
      'model_reasoning_effort = "medium"',
      '[models.new_thread]',
      "model_reasoning_effort = 'high'",
      '[profiles.example]',
      'model = "another-model"',
    ].join("\n");
    expect(parseCodexSettingsImport(source)).toEqual({
      lastComposerModelId: "gpt-6.1-sol",
      lastComposerReasoningEffort: "high",
    });
  });

  it("rejects files that have no supported fields", () => {
    expect(() => parseCodexSettingsImport('{"backendMode":"remote"}')).toThrow();
    expect(() => parseCodexSettingsImport('notes = """\nmodel = "example"\n"""')).toThrow();
  });
});
