/** @vitest-environment jsdom */
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useStartupScreen } from "./useStartupScreen";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("reveals once and removes the overlay even without an animation event", () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ pending }) => useStartupScreen(pending), {
    initialProps: { pending: true },
  });
  expect(result.current.loading).toBe(true);
  rerender({ pending: false });
  expect(result.current.revealing).toBe(true);
  rerender({ pending: true });
  expect(result.current.loading).toBe(false);
  act(() => vi.advanceTimersByTime(900));
  expect(result.current.revealing).toBe(false);
});

it("opens the interface if startup requests are too slow", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useStartupScreen(true));
  act(() => vi.advanceTimersByTime(18_000));
  expect(result.current.loading).toBe(false);
  expect(result.current.revealing).toBe(true);
});
