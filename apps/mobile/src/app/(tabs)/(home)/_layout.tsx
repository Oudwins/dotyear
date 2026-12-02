import { Stack } from "expo-router";

import { c } from "~/lib/theme";

/** Home and the detail pages it opens keep the tab bar. */
export default function HomeStack() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.app },
      }}
    />
  );
}
