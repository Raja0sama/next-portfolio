import { useCallback, useEffect, useRef } from "react";

export type SetTimer = (key: string, run: () => void, ms: number) => void;

// Keyed timeouts: setting a key again replaces its pending timeout, and all are cleared on unmount.
export function useTimers(): SetTimer {
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      pending.clear();
    };
  }, []);

  return useCallback((key, run, ms) => {
    const pending = timers.current;
    window.clearTimeout(pending.get(key));
    pending.set(
      key,
      window.setTimeout(() => {
        pending.delete(key);
        run();
      }, ms)
    );
  }, []);
}
