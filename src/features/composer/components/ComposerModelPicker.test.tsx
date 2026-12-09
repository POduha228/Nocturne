/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComposerModelPicker } from "./ComposerModelPicker";

const models = [
  { id: "one", displayName: "First model", model: "one" },
  { id: "two", displayName: "Second model", model: "two" },
];

describe("ComposerModelPicker", () => {
  afterEach(cleanup);

  it("keeps the model and effort controls in one dismissible panel", () => {
    const onSelectModel = vi.fn();
    const onSelectEffort = vi.fn();
    render(
      <ComposerModelPicker
        models={models}
        selectedModelId="one"
        onSelectModel={onSelectModel}
        reasoningOptions={["low", "medium", "high"]}
        selectedEffort="medium"
        onSelectEffort={onSelectEffort}
        reasoningSupported
        disabled={false}
        fast={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Model and reasoning/ }));
    const panel = within(screen.getByRole("dialog", { name: "Model and reasoning" }));
    fireEvent.click(panel.getByRole("button", { name: "Model: First model" }));
    expect(panel.getByRole("button", { name: "First model" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(panel.getByRole("button", { name: "Second model" }));
    const slider = panel.getByRole("slider", { name: "Reasoning effort" });
    expect(slider.getAttribute("aria-valuetext")).toBe("medium");
    fireEvent.change(slider, { target: { value: "2" } });

    expect(onSelectModel).toHaveBeenCalledWith("two");
    expect(onSelectEffort).toHaveBeenCalledWith("high");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("uses the actual effort for the effect, independently of the slider position", () => {
    const props = {
      models,
      selectedModelId: "one",
      onSelectModel: vi.fn(),
      onSelectEffort: vi.fn(),
      reasoningSupported: true,
      disabled: false,
      fast: false,
    };
    const { container, rerender } = render(
      <ComposerModelPicker {...props} reasoningOptions={["low", "medium"]} selectedEffort="medium" />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Model and reasoning/ }));
    expect(container.querySelector(".composer-model-picker")?.getAttribute("data-effort")).toBe("medium");
    expect(container.querySelector(".composer-effort-sparks")).toBeNull();

    rerender(<ComposerModelPicker {...props} reasoningOptions={["low", "medium", "ultra"]} selectedEffort="ultra" />);
    expect(container.querySelector(".composer-model-picker")?.getAttribute("data-effort")).toBe("ultra");
    expect(container.querySelector(".composer-effort-sparks")).toBeTruthy();
  });
});
