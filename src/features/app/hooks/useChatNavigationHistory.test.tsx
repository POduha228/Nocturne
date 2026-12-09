// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { useChatNavigationHistory } from "./useChatNavigationHistory";

it("replays locations without adding entries and drops forward history on a new visit", () => {
  const home = { workspaceId: null, threadId: null };
  const first = { workspaceId: "project", threadId: "first" };
  const second = { workspaceId: "project", threadId: "second" };
  const third = { workspaceId: "project", threadId: "third" };
  const { result } = renderHook(() => {
    const [location, visit] = useState<{ workspaceId: string | null; threadId: string | null }>(home);
    return { location, visit, ...useChatNavigationHistory(location, () => true, visit) };
  });

  expect(result.current.canGoBack).toBe(false);
  act(() => result.current.visit(first));
  act(() => result.current.visit(second));
  act(() => result.current.onGoBack());
  expect(result.current.location).toEqual(first);
  act(() => result.current.onGoBack());
  expect(result.current.location).toEqual(home);
  act(() => result.current.onGoForward());
  expect(result.current.location).toEqual(first);
  expect(result.current.canGoForward).toBe(true);
  act(() => result.current.visit(third));
  expect(result.current.canGoForward).toBe(false);
  act(() => result.current.onGoBack());
  expect(result.current.location).toEqual(first);
});
