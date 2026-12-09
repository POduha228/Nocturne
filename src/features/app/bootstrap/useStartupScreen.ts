import { useEffect, useState } from "react";

const STARTUP_DEADLINE_MS = 18_000;
const REVEAL_FALLBACK_MS = 900;

export function useStartupScreen(startupPending: boolean) {
  const [ready, setReady] = useState(!startupPending);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (ready) return;
    if (!startupPending) {
      setReady(true);
      return;
    }
    const timeout = window.setTimeout(() => setReady(true), STARTUP_DEADLINE_MS);
    return () => window.clearTimeout(timeout);
  }, [ready, startupPending]);

  useEffect(() => {
    if (!ready || finished) return;
    const timeout = window.setTimeout(() => setFinished(true), REVEAL_FALLBACK_MS);
    return () => window.clearTimeout(timeout);
  }, [finished, ready]);

  return {
    loading: !ready,
    revealing: ready && !finished,
    finishReveal: () => setFinished(true),
  };
}
