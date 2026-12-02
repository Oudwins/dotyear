import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { FlatList } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { searchCountries } from "@dotyear/core";

import { Flag, T } from "~/components/ui";
import { useSnapshot } from "~/lib/hooks";
import { c, font } from "~/lib/theme";

/** Pick a country to track, then set its rules. */
export default function NewCountry() {
  const snap = useSnapshot();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const list = searchCountries(query);
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.app,
        paddingTop: insets.top + 6,
        paddingHorizontal: 16,
      }}
    >
      <View
        style={{
          height: 44,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
          hitSlop={8}
        >
          <T size={16} color={c.accent}>
            Cancel
          </T>
        </Pressable>
        <T f="bodyBold">Add a country</T>
        <View style={{ width: 50 }} />
      </View>
      <TextInput
        autoFocus
        value={query}
        onChangeText={setQuery}
        placeholder="Search countries"
        placeholderTextColor={c.faint}
        accessibilityLabel="Search countries"
        style={{
          marginVertical: 12,
          borderWidth: 1,
          borderColor: c.line,
          backgroundColor: c.surface,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 10,
          fontFamily: font.body,
          fontSize: 15,
          color: c.ink,
        }}
      />
      <FlatList
        style={{
          flex: 1,
          backgroundColor: c.surface,
          borderRadius: 18,
          marginBottom: insets.bottom + 12,
        }}
        data={list}
        keyExtractor={(x) => x.code}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const tracked = snap.countriesByCode.has(item.code);
          return (
            <Pressable
              onPress={() =>
                tracked
                  ? router.replace({
                      pathname: "/countries/[code]",
                      params: { code: item.code },
                    })
                  : router.replace({
                      pathname: "/countries/[code]/edit",
                      params: { code: item.code },
                    })
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                minHeight: 46,
                paddingHorizontal: 14,
                borderBottomWidth: 1,
                borderBottomColor: c.line,
              }}
            >
              <Flag code={item.code} size={18} />
              <T f="bodyMedium" style={{ flex: 1 }}>
                {item.name}
              </T>
              {tracked ? (
                <T size={12.5} color={c.muted}>
                  Added
                </T>
              ) : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
