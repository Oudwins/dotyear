import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { c } from "~/lib/theme";
import { Chevron, CloseButton, FieldRow, T } from "./ui";

/** A bottom sheet over a dimmed screen, within thumb reach. */
export function Sheet({
  open,
  onClose,
  children,
  style,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, justifyContent: "flex-end" }}
      >
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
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
          style={[
            {
              backgroundColor: c.app,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: Math.max(26, insets.bottom + 12),
              maxHeight: "90%",
            },
            style,
          ]}
        >
          <Grab />
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Grab() {
  return (
    <View
      style={{
        width: 38,
        height: 5,
        borderRadius: 9,
        backgroundColor: "#C9D1D3",
        alignSelf: "center",
        marginBottom: 12,
      }}
    />
  );
}

export function SheetHead({
  title,
  sub,
  onClose,
}: {
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 4,
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <T f="display" size={24}>
          {title}
        </T>
        {sub ? (
          <T size={14} color={c.muted}>
            {sub}
          </T>
        ) : null}
      </View>
      <CloseButton onPress={onClose} />
    </View>
  );
}

/** A row value that opens a list of options, like a native select. */
export function OptionRow<V extends string | number | null>({
  label,
  value,
  options,
  onChange,
  last,
}: {
  label: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
  last?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <FieldRow label={label} last={last}>
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          flexShrink: 1,
        }}
        accessibilityRole="button"
      >
        <T f="bodyBold" numberOfLines={1} style={{ flexShrink: 1 }}>
          {current?.label ?? ""}
        </T>
        <Chevron />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <SheetHead title={label} onClose={() => setOpen(false)} />
        {/* Long lists (31 days, months) scroll within the sheet. */}
        <ScrollView
          style={{
            flexGrow: 0,
            flexShrink: 1,
            backgroundColor: c.surface,
            borderRadius: 18,
            marginTop: 10,
          }}
        >
          {options.map((o, i) => (
            <Pressable
              key={String(o.value)}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                minHeight: 48,
                paddingHorizontal: 14,
                borderBottomWidth: i === options.length - 1 ? 0 : 1,
                borderBottomColor: c.line,
              }}
            >
              <T
                f={o.value === value ? "bodyBold" : "body"}
                style={{ flex: 1 }}
                color={o.value === value ? c.accent : c.ink}
              >
                {o.label}
              </T>
              {o.value === value && <T color={c.accent}>✓</T>}
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </FieldRow>
  );
}
