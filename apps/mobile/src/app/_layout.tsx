import { useEffect, useSyncExternalStore } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import "../styles.css";

import { T } from "~/components/ui";
import { store } from "~/lib/store";
import { c, fontAssets } from "~/lib/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  // Keep the splash until fonts and the stored data are ready, so screens
  // never flash empty lists first.
  // Only these two values, so logging a day doesn't redraw the navigator.
  const ready = useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().ready,
  );
  const dataError = useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().error,
  );
  const shown = (loaded || error) && ready;
  useEffect(() => {
    if (shown) void SplashScreen.hideAsync();
  }, [shown]);
  if (!shown) return null;
  if (dataError)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.app,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          gap: 6,
        }}
      >
        <T f="display" size={20} style={{ textAlign: "center" }}>
          Can't open your data on this phone
        </T>
        <T size={14} color={c.muted} style={{ textAlign: "center" }}>
          {dataError}. Try closing and reopening the app.
        </T>
      </View>
    );
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.app }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.app },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="habits/new"
          options={{ animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="habits/[id]/edit"
          options={{ animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="countries/new"
          options={{ animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="countries/[code]/edit"
          options={{ animation: "slide_from_bottom" }}
        />
      </Stack>
      <StatusBar style="dark" />
    </GestureHandlerRootView>
  );
}
