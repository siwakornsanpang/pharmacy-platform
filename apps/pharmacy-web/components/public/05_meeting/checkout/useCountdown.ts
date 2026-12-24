import { useCallback, useSyncExternalStore } from "react";

// Read absolute server deadlines on every tick, including when a background
// tab wakes up or the visitor requests another code.
export function useCountdown(until?: string | null) {
  const deadline = until ? Date.parse(until) : 0;
  const remaining = useCallback(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)), [deadline]);
  const subscribe = useCallback(
    (tick: () => void) => {
      if (!remaining()) return () => {};
      const id = window.setInterval(() => {
        tick();
        if (!remaining()) window.clearInterval(id);
      }, 1000);
      return () => window.clearInterval(id);
    },
    [remaining],
  );
  return useSyncExternalStore(subscribe, remaining, () => 0);
}
