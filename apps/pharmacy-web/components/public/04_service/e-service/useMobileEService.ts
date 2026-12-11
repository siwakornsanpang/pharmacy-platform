"use client";

import { useSyncExternalStore } from "react";

const mobileQuery = "(max-width: 640px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(mobileQuery);
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

export default function useMobileEService() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(mobileQuery).matches ?? false, () => false);
}
