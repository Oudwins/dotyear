import { BricolageGrotesque_500Medium } from "@expo-google-fonts/bricolage-grotesque/500Medium";
import { BricolageGrotesque_600SemiBold } from "@expo-google-fonts/bricolage-grotesque/600SemiBold";
import { BricolageGrotesque_700Bold } from "@expo-google-fonts/bricolage-grotesque/700Bold";
import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque/800ExtraBold";
import { Onest_400Regular } from "@expo-google-fonts/onest/400Regular";
import { Onest_500Medium } from "@expo-google-fonts/onest/500Medium";
import { Onest_700Bold } from "@expo-google-fonts/onest/700Bold";

import { palette } from "@dotyear/core";

/** Fonts to load at startup. React Native picks a weight by family name. */
export const fontAssets = {
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  Onest_400Regular,
  Onest_500Medium,
  Onest_700Bold,
};

export const font = {
  body: "Onest_400Regular",
  bodyMedium: "Onest_500Medium",
  bodyBold: "Onest_700Bold",
  displayMedium: "BricolageGrotesque_500Medium",
  displaySemi: "BricolageGrotesque_600SemiBold",
  display: "BricolageGrotesque_700Bold",
  displayHeavy: "BricolageGrotesque_800ExtraBold",
} as const;

export type FontKey = keyof typeof font;

export const c = palette;
