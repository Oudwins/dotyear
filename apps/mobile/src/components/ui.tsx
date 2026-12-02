import type { ReactNode } from "react";
import type {
  PressableProps,
  StyleProp,
  TextProps,
  TextStyle,
  ViewStyle,
} from "react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg";

import type { Tri } from "@dotyear/core";
import { flagEmoji, SWATCHES } from "@dotyear/core";

import type { FontKey } from "~/lib/theme";
import { c, font } from "~/lib/theme";
import { CloseIcon } from "./icons";

export function T({
  f = "body",
  size = 15,
  color = c.ink,
  style,
  ...rest
}: TextProps & {
  f?: FontKey;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: font[f], fontSize: size, color }, style]}
    />
  );
}

export function Flag({ code, size = 16 }: { code: string; size?: number }) {
  return (
    <Text
      style={{ fontSize: size, lineHeight: size * 1.25 }}
      accessibilityElementsHidden
    >
      {flagEmoji(code)}
    </Text>
  );
}

/** A habit's dot: filled for "do", a ring for "avoid". */
export function Dot({
  color,
  ring,
  size = 10,
}: {
  color: string;
  ring?: boolean;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: ring ? "transparent" : color,
        borderWidth: ring ? (size > 9 ? 2 : size > 5 ? 1.5 : 1) : 0,
        borderColor: color,
      }}
    />
  );
}

export function TriBox({ state, color }: { state: Tri; color: string }) {
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 7,
        borderWidth: 2,
        borderColor: state === "off" ? c.checkbox : color,
        backgroundColor: state === "on" ? color : "#fff",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {state === "on" && (
        <View
          style={{
            width: 6,
            height: 11,
            borderRightWidth: 2.5,
            borderBottomWidth: 2.5,
            borderColor: "#fff",
            transform: [{ rotate: "45deg" }],
            marginTop: -2,
          }}
        />
      )}
      {state === "mixed" && (
        <View
          style={{
            width: 10,
            height: 2.5,
            borderRadius: 2,
            backgroundColor: color,
          }}
        />
      )}
    </View>
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
}) {
  return (
    <Press
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={() => onChange(!on)}
      style={{
        width: 51,
        height: 31,
        borderRadius: 16,
        backgroundColor: on ? c.accent : "#D4DBDD",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: on ? 22 : 2,
          width: 27,
          height: 27,
          borderRadius: 14,
          backgroundColor: "#fff",
          elevation: 2,
        }}
      />
    </Press>
  );
}

export function Seg<V extends string>({
  options,
  value,
  onChange,
  small,
  style,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          backgroundColor: c.segment,
          borderRadius: 11,
          padding: 3,
        },
        style,
      ]}
      accessibilityRole="tablist"
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Press
            key={o.value}
            accessibilityRole="tab"
            // One label, so the width-holding copy isn't read out twice.
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{
              flex: small ? undefined : 1,
              paddingVertical: small ? 5 : 8,
              paddingHorizontal: small ? 12 : 4,
              borderRadius: 9,
              backgroundColor: on ? "#fff" : "transparent",
              elevation: on ? 1 : 0,
              alignItems: "center",
            }}
          >
            {/* An invisible bold copy holds the width, so tabs never shift. */}
            <T f="bodyBold" size={small ? 13 : 14} style={{ opacity: 0 }}>
              {o.label}
            </T>
            <T
              f={on ? "bodyBold" : "body"}
              size={small ? 13 : 14}
              color={on ? c.ink : c.muted}
              style={{ position: "absolute", top: small ? 5 : 8 }}
            >
              {o.label}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 9999,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const [text, setText] = useState<string | null>(null);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 10,
        overflow: "hidden",
      }}
    >
      <Press
        accessibilityLabel={`Fewer ${label}`}
        onPress={() => {
          setText(null);
          onChange(clamp(value - 1));
        }}
        style={s.stepBtn}
      >
        <T size={18} color={c.accent}>
          −
        </T>
      </Press>
      <TextInput
        accessibilityLabel={label}
        keyboardType="number-pad"
        value={text ?? String(value)}
        onChangeText={(t) => {
          // Apply as you type: tapping Save doesn't always blur the field.
          const digits = t.replace(/\D/g, "");
          setText(digits);
          const n = Number(digits);
          if (digits && n > 0) onChange(Math.min(n, max));
        }}
        onBlur={() => {
          const n = Number(text);
          if (text && n > 0) onChange(clamp(n));
          setText(null);
        }}
        style={{
          width: 52,
          height: 32,
          paddingVertical: 0,
          textAlign: "center",
          fontFamily: font.display,
          fontSize: 18,
          color: c.ink,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: c.line,
        }}
      />
      <Press
        accessibilityLabel={`More ${label}`}
        onPress={() => {
          setText(null);
          onChange(clamp(value + 1));
        }}
        style={s.stepBtn}
      >
        <T size={18} color={c.accent}>
          +
        </T>
      </Press>
    </View>
  );
}

export function Swatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
        paddingTop: 4,
        paddingBottom: 14,
      }}
      accessibilityRole="radiogroup"
    >
      {SWATCHES.map((sw) => {
        const on = sw.toLowerCase() === value.toLowerCase();
        return (
          <Press
            key={sw}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={sw}
            onPress={() => onChange(sw)}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              borderWidth: 2,
              borderColor: on ? sw : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: on ? 28 : 34,
                height: on ? 28 : 34,
                borderRadius: 17,
                backgroundColor: sw,
              }}
            />
          </Press>
        );
      })}
    </View>
  );
}

export function Field({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 4,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function FieldRow({
  label,
  children,
  last,
}: {
  label: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 50,
        gap: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.line,
      }}
    >
      <T size={14} color={c.muted}>
        {label}
      </T>
      {children}
    </View>
  );
}

export function Chevron() {
  return (
    <View
      style={{
        width: 8,
        height: 8,
        borderTopWidth: 2,
        borderRightWidth: 2,
        borderColor: c.chevron,
        transform: [{ rotate: "45deg" }],
      }}
    />
  );
}

export function SectionTitle({
  children,
  action,
  style,
}: {
  children: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          marginTop: 22,
          marginBottom: 10,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "baseline",
        },
        style,
      ]}
    >
      <T f="displaySemi" size={18}>
        {children}
      </T>
      {action}
    </View>
  );
}

export function LinkText({
  children,
  onPress,
  size = 14,
  bold,
}: {
  children: ReactNode;
  onPress: () => void;
  size?: number;
  bold?: boolean;
}) {
  return (
    <Press onPress={onPress} hitSlop={8} accessibilityRole="button">
      <T size={size} f={bold ? "bodyBold" : "body"} color={c.accent}>
        {children}
      </T>
    </Press>
  );
}

const pressedStyle = { opacity: 0.6 };

/** A Pressable that dims a little while pressed, so every tap shows at once. */
export function Press({ style, ...props }: PressableProps) {
  return (
    <Pressable
      {...props}
      style={(state) => [
        typeof style === "function" ? style(state) : style,
        state.pressed && !props.disabled ? pressedStyle : null,
      ]}
    />
  );
}

export function Button({
  children,
  onPress,
  kind = "primary",
  style,
  disabled,
}: {
  children: ReactNode;
  onPress?: () => void;
  kind?: "primary" | "secondary" | "danger";
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          backgroundColor: kind === "primary" ? c.accent : c.surface,
          borderWidth: kind === "primary" ? 0 : 1,
          borderColor: c.line,
        },
        style,
      ]}
    >
      <T
        f="bodyBold"
        size={16}
        color={kind === "primary" ? "#fff" : kind === "danger" ? c.warn : c.ink}
      >
        {children}
      </T>
    </Pressable>
  );
}

export function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Press
      accessibilityLabel="Close"
      onPress={onPress}
      hitSlop={8}
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: c.segment,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CloseIcon size={14} color={c.muted} />
    </Press>
  );
}

export function Chip({ goal, small }: { goal: boolean; small?: boolean }) {
  return (
    <View
      style={{
        borderRadius: 999,
        paddingHorizontal: small ? 7 : 9,
        paddingVertical: small ? 1 : 3,
        backgroundColor: goal ? c.goalSoft : c.accentSoft,
        marginLeft: small ? 8 : 0,
      }}
    >
      <T
        f="bodyBold"
        size={small ? 11 : 12}
        color={goal ? c.goalInk : c.accent}
      >
        {goal ? "Goal" : "Limit"}
      </T>
    </View>
  );
}

/** Progress bar; `forecast` adds a striped stretch after the used part. */
export function Bar({
  value,
  max,
  color,
  forecast,
  goal,
  thin,
}: {
  value: number;
  max: number;
  color: string;
  forecast?: number;
  goal?: boolean;
  thin?: boolean;
}) {
  const [w, setW] = useState(0);
  const h = thin ? 7 : 10;
  const frac = (n: number) => Math.max(0, Math.min(1, n / Math.max(1, max)));
  const used = frac(value) * w;
  const fore =
    forecast !== undefined && forecast > value ? frac(forecast) * w : used;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{
        height: h,
        marginVertical: thin ? 5 : 8,
        borderRadius: h / 2,
        overflow: "hidden",
        backgroundColor: c.track,
      }}
    >
      {w > 0 && (
        <Svg width={w} height={h}>
          <Defs>
            <Pattern
              id="stripes"
              patternUnits="userSpaceOnUse"
              width={6}
              height={6}
              patternTransform="rotate(45)"
            >
              <Rect width={6} height={6} fill={color} opacity={0.35} />
              <Line
                x1={0}
                y1={0}
                x2={0}
                y2={6}
                stroke={color}
                strokeWidth={6}
              />
            </Pattern>
          </Defs>
          {fore > used && (
            <Rect
              x={Math.max(0, used - h)}
              width={fore - Math.max(0, used - h)}
              height={h}
              rx={h / 2}
              fill="url(#stripes)"
            />
          )}
          <Rect width={used} height={h} rx={h / 2} fill={color} />
          {goal && (
            <Rect x={w - 3} width={3} height={h} rx={1.5} fill={c.ink} />
          )}
        </Svg>
      )}
    </View>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 18,
        paddingHorizontal: 20,
        paddingVertical: 24,
        alignItems: "center",
      }}
    >
      <T f="display" size={18}>
        {title}
      </T>
      {children ? (
        <T
          size={14}
          color={c.muted}
          style={{ textAlign: "center", marginTop: 4, maxWidth: 280 }}
        >
          {children}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </View>
  );
}

export function SmallButton({
  children,
  onPress,
}: {
  children: ReactNode;
  onPress: () => void;
}) {
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      style={{
        backgroundColor: c.accent,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
      }}
    >
      <T f="bodyBold" color="#fff">
        {children}
      </T>
    </Press>
  );
}

export const s = StyleSheet.create({
  stepBtn: {
    width: 36,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { backgroundColor: c.surface, borderRadius: 18 },
  row: { flexDirection: "row", alignItems: "center" },
});
