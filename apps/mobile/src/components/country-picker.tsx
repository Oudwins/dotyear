import { useState } from "react";
import { Modal, Pressable, TextInput, View } from "react-native";
import { FlatList } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { searchCountries } from "@dotyear/core";

import { c, font } from "~/lib/theme";
import { Grab, SheetHead } from "./sheet";
import { Button, Flag, T, TriBox } from "./ui";

/** Search the world's countries. Pick one, or several with `multi`. */
export function CountryPicker({
  open,
  onClose,
  title,
  exclude = [],
  multi,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  exclude?: string[];
  multi?: { selected: string[]; onDone: (codes: string[]) => void };
  onPick?: (code: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>(multi?.selected ?? []);
  const list = searchCountries(query).filter((x) => !exclude.includes(x.code));
  const close = () => {
    setQuery("");
    onClose();
  };
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={close}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable
          onPress={close}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: c.dim,
          }}
        />
        <View
          style={{
            height: "85%",
            backgroundColor: c.app,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: Math.max(20, insets.bottom + 10),
          }}
        >
          <Grab />
          <SheetHead title={title} onClose={close} />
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
            style={{ flex: 1, backgroundColor: c.surface, borderRadius: 18 }}
            data={list}
            keyExtractor={(x) => x.code}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <T size={14} color={c.muted} style={{ padding: 16 }}>
                No country matches “{query}”.
              </T>
            }
            renderItem={({ item }) => {
              const on = picked.includes(item.code);
              return (
                <Pressable
                  onPress={() => {
                    if (multi)
                      setPicked(
                        on
                          ? picked.filter((p) => p !== item.code)
                          : [...picked, item.code],
                      );
                    else {
                      onPick?.(item.code);
                      close();
                    }
                  }}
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
                  {multi ? (
                    <TriBox state={on ? "on" : "off"} color={c.accent} />
                  ) : null}
                  <Flag code={item.code} size={18} />
                  <T f="bodyMedium" style={{ flex: 1 }}>
                    {item.name}
                  </T>
                </Pressable>
              );
            }}
          />
          {multi ? (
            <Button
              style={{ marginTop: 12 }}
              disabled={!picked.length}
              onPress={() => {
                multi.onDone(picked);
                close();
              }}
            >
              {picked.length === 1
                ? "Use 1 country"
                : `Use ${picked.length} countries`}
            </Button>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
