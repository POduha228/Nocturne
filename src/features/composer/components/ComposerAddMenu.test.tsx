/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ComposerAddMenu } from "./ComposerAddMenu";

it("opens the add menu and selects the requested native path picker", () => {
  const onPickPaths = vi.fn();
  render(<ComposerAddMenu disabled={false} skills={[]} onSelectSkill={vi.fn()} onPickPaths={onPickPaths} />);

  const trigger = screen.getByRole("button", { name: "Add to message" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Files and folders" }));
  fireEvent.click(screen.getByRole("button", { name: "Add folders" }));
  expect(onPickPaths).toHaveBeenLastCalledWith(true);
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Files and folders" }));
  fireEvent.click(screen.getByRole("button", { name: "Add files" }));
  expect(onPickPaths).toHaveBeenLastCalledWith(false);
});
