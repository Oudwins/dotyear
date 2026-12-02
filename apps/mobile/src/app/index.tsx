import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack } from "expo-router";

import { dayOfYear } from "@dotyear/core";

export default function Index() {
  const today = new Date();
  return (
    <SafeAreaView className="bg-background">
      <Stack.Screen options={{ title: "Dotyear" }} />
      <View className="bg-background h-full w-full items-center justify-center gap-2 p-4">
        <Text className="text-foreground text-5xl font-bold">Dotyear</Text>
        <Text className="text-muted-foreground">
          Day {dayOfYear(today)} of {today.getFullYear()}
        </Text>
      </View>
    </SafeAreaView>
  );
}
