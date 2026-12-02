import type { ComponentProps } from "react";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router";

import {
  AddIcon,
  CalendarIcon,
  HomeIcon,
  SettingsIcon,
} from "~/components/icons";
import { AddSheet } from "~/components/sheets";
import { T } from "~/components/ui";
import { useSync } from "~/lib/hooks";
import { c } from "~/lib/theme";

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.app },
      }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="add" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

/** Home, Calendar, Add (a sheet, not a page) and Settings. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const { status } = useSync();
  const current = state.routes[state.index]?.name;
  const tab = (
    name: string,
    label: string,
    Icon: typeof HomeIcon,
    onPress?: () => void,
  ) => {
    const on = current === name;
    const color = on ? c.accent : c.muted;
    return (
      <Pressable
        key={name}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        accessibilityLabel={label}
        onPress={
          onPress ??
          (() => {
            if (on && name === "(home)")
              navigation.navigate("(home)", { screen: "index" });
            else navigation.navigate(name);
          })
        }
        style={{ width: 76, alignItems: "center", gap: 3 }}
      >
        <Icon size={25} color={color} />
        <T f={on ? "bodyBold" : "body"} size={11.5} color={color}>
          {label}
        </T>
        {name === "settings" && status.state === "error" ? (
          <View
            style={{
              position: "absolute",
              top: 0,
              right: 20,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: c.warn,
            }}
          />
        ) : null}
      </Pressable>
    );
  };
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-around",
        borderTopWidth: 1,
        borderTopColor: c.line,
        backgroundColor: "rgba(255,255,255,0.96)",
        paddingTop: 8,
        paddingBottom: Math.max(10, insets.bottom),
        paddingHorizontal: 12,
      }}
    >
      {tab("(home)", "Home", HomeIcon)}
      {tab("calendar", "Calendar", CalendarIcon)}
      {tab("add", "Add", AddIcon, () => setAdding(true))}
      {tab("settings", "Settings", SettingsIcon)}
      <AddSheet open={adding} onClose={() => setAdding(false)} />
    </View>
  );
}
