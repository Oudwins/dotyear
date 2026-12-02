import { useEffect, useState, useSyncExternalStore } from "react";

import { todayISO } from "@dotyear/core";

import { getStore } from "./store";

export function useSnapshot() {
  const store = getStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

export function useSync() {
  const { sync } = getStore();
  const status = useSyncExternalStore(sync.subscribe, sync.getStatus);
  const config = useSyncExternalStore(sync.subscribe, sync.getConfig);
  return { status, config, sync };
}

/** Today's date on this device; updates when the day changes. */
export function useToday() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const update = () => setToday(todayISO());
    const id = setInterval(update, 60_000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", update);
    };
  }, []);
  return today;
}

const DESKTOP = "(min-width: 1024px)";

export function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(DESKTOP);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(DESKTOP).matches,
  );
}
