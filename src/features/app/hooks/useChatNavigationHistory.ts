import { useState } from "react";

type ChatLocation = {
  workspaceId: string | null;
  threadId: string | null;
};

const HISTORY_LIMIT = 100;

function sameLocation(left: ChatLocation, right: ChatLocation) {
  return left.workspaceId === right.workspaceId && left.threadId === right.threadId;
}

export function useChatNavigationHistory(
  location: ChatLocation,
  canOpen: (location: ChatLocation) => boolean,
  openLocation: (location: ChatLocation) => void,
) {
  const [history, setHistory] = useState({
    entries: [location],
    current: 0,
    observed: location,
  });

  if (!sameLocation(history.observed, location)) {
    if (sameLocation(history.entries[history.current], location)) {
      setHistory({ ...history, observed: location });
    } else {
      const entries = [...history.entries.slice(0, history.current + 1), location].slice(-HISTORY_LIMIT);
      setHistory({ entries, current: entries.length - 1, observed: location });
    }
  }

  function findTarget(direction: -1 | 1) {
    for (let index = history.current + direction; index >= 0 && index < history.entries.length; index += direction) {
      if (canOpen(history.entries[index]) && !sameLocation(location, history.entries[index])) {
        return index;
      }
    }
    return -1;
  }

  function navigate(index: number) {
    if (index < 0) return;
    setHistory({ ...history, current: index });
    openLocation(history.entries[index]);
  }

  const back = findTarget(-1);
  const forward = findTarget(1);
  return {
    canGoBack: back >= 0,
    canGoForward: forward >= 0,
    onGoBack: () => navigate(back),
    onGoForward: () => navigate(forward),
  };
}
