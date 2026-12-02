import type { ReactNode, RefObject } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type { ScrollView as GestureScrollView } from "react-native-gesture-handler";
import { Pressable, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { c } from "~/lib/theme";
import { ChevronLeft } from "./icons";
import { T } from "./ui";

/** A page that scrolls on its own, with an optional dock pinned at the bottom. */
export function Screen({
  children,
  dock,
  contentStyle,
  scroll = true,
  overlay,
  scrollRef,
}: {
  children: ReactNode;
  dock?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  overlay?: ReactNode;
  scrollRef?: RefObject<GestureScrollView | null>;
}) {
  const insets = useSafeAreaInsets();
  const pad = [
    { paddingHorizontal: 16, paddingTop: insets.top + 6, paddingBottom: 18 },
    contentStyle,
  ];
  return (
    <View style={{ flex: 1, backgroundColor: c.app }}>
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={pad}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad]}>{children}</View>
      )}
      {dock ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: c.line,
            backgroundColor: c.app,
            paddingHorizontal: 16,
            paddingVertical: 8,
          }}
        >
          {dock}
        </View>
      ) : null}
      {/* Keep scrolled content from showing through the status bar. */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: c.app,
        }}
      />
      {overlay}
    </View>
  );
}

/** Back link and an action, like the phone frames' top row. */
export function NavRow({
  back,
  action,
}: {
  back?: string;
  action?: ReactNode;
}) {
  const router = useRouter();
  return (
    <View
      style={{
        height: 44,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      {back ? (
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
          hitSlop={8}
          style={{ flexDirection: "row", alignItems: "center", gap: 2 }}
        >
          <ChevronLeft size={20} color={c.accent} />
          <T size={16} color={c.accent}>
            {back}
          </T>
        </Pressable>
      ) : (
        <View />
      )}
      {action}
    </View>
  );
}

/** Cancel / title / Save row for edit screens. */
export function EditRow({
  title,
  onCancel,
  onSave,
  saveLabel = "Save",
  canSave = true,
}: {
  title: string;
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
  canSave?: boolean;
}) {
  return (
    <View
      style={{
        height: 44,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <Pressable onPress={onCancel} hitSlop={8}>
        <T size={16} color={c.accent}>
          Cancel
        </T>
      </Pressable>
      <T f="bodyBold">{title}</T>
      <Pressable
        onPress={onSave}
        disabled={!canSave}
        hitSlop={8}
        style={{ opacity: canSave ? 1 : 0.4 }}
      >
        <T f="bodyBold" size={16} color={c.accent}>
          {saveLabel}
        </T>
      </Pressable>
    </View>
  );
}
