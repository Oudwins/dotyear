import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import "../styles.css";

import { c, fontAssets } from "~/lib/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;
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
