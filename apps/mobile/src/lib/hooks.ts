import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";

import { todayISO } from "@dotyear/core";

import { store } from "./store";

export function useSnapshot() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

export function useSync() {
  const { sync } = store;
  const status = useSyncExternalStore(sync.subscribe, sync.getStatus);
  const config = useSyncExternalStore(sync.subscribe, sync.getConfig);
  return { status, config, sync };
}

/** Today's date on this device; updates when the day changes or the app comes back. */
export function useToday() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const update = () => setToday(todayISO());
    const id = setInterval(update, 60_000);
    const sub = AppState.addEventListener(
      "change",
      (s) => s === "active" && update(),
    );
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
  return today;
}
