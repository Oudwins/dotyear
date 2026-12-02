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

/** True once the saved sync settings have loaded from the device. */
export function useSyncLoaded() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let live = true;
    void store.sync.ready.then(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, []);
  return loaded;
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
