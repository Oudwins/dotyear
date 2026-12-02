import { useRef } from "react";
import { Pressable, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useRouter } from "expo-router";

import { SWATCHES, yearStrips } from "@dotyear/core";

import { useSnapshot } from "~/lib/hooks";
import { c } from "~/lib/theme";
import { CheckIcon, ChevronDown, GlobeIcon } from "./icons";
import { Sheet, SheetHead } from "./sheet";
import { Chevron, T } from "./ui";

/** The year as a button that opens the year picker. */
export function YearButton({
  year,
  open,
  onPress,
  size = 34,
}: {
  year: number;
  open: boolean;
  onPress: () => void;
  size?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${year}, pick a year`}
      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
    >
      <T f="displayHeavy" size={size} style={{ letterSpacing: -1 }}>
        {year}
      </T>
      <View
        style={{
          marginTop: 4,
          transform: [{ rotate: open ? "180deg" : "0deg" }],
        }}
      >
        <ChevronDown size={20} color={c.muted} />
      </View>
    </Pressable>
  );
}

/** A scrolling grid of years; each strip shows which months have entries. */
export function YearPicker({
  open,
  onClose,
  year,
  currentYear,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  year: number;
  currentYear: number;
  onPick: (y: number) => void;
}) {
  const snap = useSnapshot();
  const strips = yearStrips(snap.days.values(), currentYear);
  const scroller = useRef<ScrollView>(null);
  return (
    <Sheet open={open} onClose={onClose}>
      <SheetHead title="Pick a year" onClose={onClose} />
      <T size={14} color={c.muted} style={{ marginTop: 2, marginBottom: 12 }}>
        The strip under each year shows which months have anything logged.
      </T>
      <ScrollView
        ref={scroller}
        style={{ maxHeight: 300 }}
        onContentSizeChange={() =>
          scroller.current?.scrollToEnd({ animated: false })
        }
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {strips.map((s) => {
            const on = s.year === year;
            return (
              <Pressable
                key={s.year}
                onPress={() => {
                  onPick(s.year);
                  onClose();
                }}
                style={{
                  width: "31.5%",
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: on ? c.accent : "transparent",
                  backgroundColor: on ? c.accentWash : c.surface,
                  paddingHorizontal: 12,
                  paddingTop: 11,
                  paddingBottom: 12,
                }}
              >
                <T
                  f={on || s.any ? "display" : "displayMedium"}
                  size={19}
                  color={on ? c.accent : s.any ? c.ink : c.faint}
                  style={{ marginBottom: 7 }}
                >
                  {s.year}
                </T>
                <View style={{ flexDirection: "row", gap: 2 }}>
                  {s.months.map((m, i) => (
                    <View
                      key={i}
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 2,
                        backgroundColor: m ? c.accent : c.empty,
                        opacity: m ? 0.75 : 1,
                      }}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </Sheet>
  );
}

/** Add a habit or a country. Logging happens on the days themselves. */
export function AddSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const go = (to: "/habits/new" | "/countries/new") => {
    onClose();
    router.push(to);
  };
  const option = (
    title: string,
    sub: string,
    color: string,
    icon: React.ReactNode,
    onPress: () => void,
  ) => (
    <Pressable
      onPress={onPress}
      style={{
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: c.surface,
        borderRadius: 16,
        padding: 14,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: color,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <T f="bodyBold" size={16}>
          {title}
        </T>
        <T size={13} color={c.muted}>
          {sub}
        </T>
      </View>
      <Chevron />
    </Pressable>
  );
  return (
    <Sheet open={open} onClose={onClose}>
      <SheetHead title="Add" onClose={onClose} />
      {option(
        "A habit",
        "Something you do, or something you're cutting out",
        SWATCHES[0],
        <CheckIcon />,
        () => go("/habits/new"),
      )}
      {option(
        "A country",
        "Count your days there against one or more rules",
        c.accent,
        <GlobeIcon />,
        () => go("/countries/new"),
      )}
      <T
        size={13}
        color={c.muted}
        style={{ paddingHorizontal: 4, paddingTop: 12, paddingBottom: 4 }}
      >
        To log days, tap them on Home or in the Calendar.
      </T>
    </Sheet>
  );
}
