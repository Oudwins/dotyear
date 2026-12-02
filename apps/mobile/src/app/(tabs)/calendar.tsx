import type { ScrollView } from "react-native-gesture-handler";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  countryShortName,
  dateParts,
  dayLooks,
  MONTHS_SHORT,
  tint,
  yearKey,
} from "@dotyear/core";

import {
  MonthGrid,
  monthGridOffset,
  YearCalendar,
  yearCalendarOffset,
  yearMonthOffset,
} from "~/components/calendars";
import { Chevrons } from "~/components/detail";
import { LOG_SHEET_SHARE, LogSheet } from "~/components/log";
import { useDayPicking } from "~/components/picking";
import { Screen } from "~/components/screen";
import { YearButton, YearPicker } from "~/components/sheets";
import { Dot, Seg, T } from "~/components/ui";
import { useSnapshot, useToday } from "~/lib/hooks";
import { c } from "~/lib/theme";

export default function CalendarPage() {
  const snap = useSnapshot();
  const today = useToday();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const titleSize = width < 360 ? 21 : 26;
  const now = dateParts(today);
  const [view, setView] = useState<"year" | "month">("year");
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [yearPicker, setYearPicker] = useState(false);
  const picking = useDayPicking(today, true);
  const scrollRef = useRef<ScrollView>(null);
  const calendarTop = useRef(0);
  const openedAt = useRef<string | null>(null);
  // Year view opens on the month you were looking at (this month at first).
  // Until that scroll lands the page stays invisible, so it never shows
  // January and then jumps.
  const viewKey = `${view}-${year}`;
  const [placed, setPlaced] = useState<string | null>(null);
  const headerH = useRef(0);
  const place = () => {
    // Leaving Year view means the next visit places it again.
    if (view !== "year") openedAt.current = null;
    if (view !== "year" || openedAt.current === viewKey) return;
    openedAt.current = viewKey;
    scrollRef.current?.scrollTo({
      y: Math.max(
        0,
        calendarTop.current +
          yearMonthOffset(year, month, "all") -
          headerH.current,
      ),
      animated: false,
    });
    requestAnimationFrame(() => setPlaced(viewKey));
  };
  // Switching year may not change the calendar's size (no new layout), so
  // place it here too once it has been laid out.
  // After a view switch the calendar's new layout places it (onLayout);
  // here only cover stepping years, which may keep the same size.
  const lastView = useRef(view);
  useEffect(() => {
    const switched = lastView.current !== view;
    lastView.current = view;
    if (!switched && calendarTop.current) place();
  });
  const first = picking.selection[0];
  const open = first !== undefined;

  // When the sheet opens, scroll the picked days into view above it, once
  // any drag has ended (moving the grid mid-drag would change the pick).
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!open) scrolledFor.current = null;
    if (!open || !first || picking.dragging || scrolledFor.current) return;
    scrolledFor.current = first;
    const y =
      view === "year"
        ? yearCalendarOffset(year, first, "all")
        : monthGridOffset(year, month, first);
    scrollRef.current?.scrollTo({
      y: Math.max(0, calendarTop.current + y - 12),
      animated: true,
    });
  }, [open, first, picking.dragging, view, year, month]);

  // Day colors are worked out once per data change and shared.
  const look = useMemo(() => dayLooks(snap), [snap]);
  const mode = useMemo(() => ({ kind: "all" as const, look }), [look]);
  // The arrows step a year in Year view and a month in Month view, so the
  // header's controls are the same in both and nothing moves.
  const shift = (delta: number) => {
    if (view === "year") return setYear(year + delta);
    const m = month - 1 + delta;
    setYear(year + Math.floor(m / 12));
    setMonth((((m % 12) + 12) % 12) + 1);
  };

  // The key names every country and habit shown this year.
  const { countries: keyCountries, habits: keyHabits } = yearKey(snap, year);

  return (
    <Screen
      scrollRef={scrollRef}
      stickyHeader
      overlay={
        <LogSheet
          selection={picking.selection}
          today={today}
          onClose={picking.clear}
        />
      }
      contentStyle={{
        opacity: view !== "year" || placed === viewKey ? 1 : 0,
        paddingBottom: picking.selection.length ? height * LOG_SHEET_SHARE : 18,
      }}
    >
      {/* Pinned while the year scrolls, covering the status bar area too. */}
      <View
        onLayout={(e) => (headerH.current = e.nativeEvent.layout.height)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          // On narrow phones the controls drop below the title instead of clipping.
          flexWrap: "wrap",
          gap: 8,
          backgroundColor: c.app,
          marginHorizontal: -16,
          paddingHorizontal: 16,
          marginTop: -(insets.top + 6),
          paddingTop: insets.top + 10,
          paddingBottom: 10,
        }}
      >
        {/* One title height in both views, so the controls stay put. */}
        <View style={{ height: 42, justifyContent: "center" }}>
          {view === "year" ? (
            <YearButton
              year={year}
              open={yearPicker}
              onPress={() => setYearPicker(true)}
            />
          ) : (
            <T f="display" size={titleSize}>
              {MONTHS_SHORT[month - 1]}{" "}
              <T f="displayMedium" size={titleSize} color={c.faint}>
                {year}
              </T>
            </T>
          )}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Seg
            small
            options={[
              { value: "year", label: "Year" },
              { value: "month", label: "Month" },
            ]}
            value={view}
            onChange={setView}
          />
          <Chevrons
            onPrev={() => shift(-1)}
            onNext={() => shift(1)}
            label={view}
          />
        </View>
      </View>
      {snap.ready && snap.days.size === 0 ? (
        <T
          size={13}
          color={c.muted}
          style={{ paddingHorizontal: 4, paddingBottom: 12 }}
        >
          Tap a day to log where you were and what you did.{" "}
          {view === "year"
            ? "Hold a day, then drag, to log several at once."
            : "Drag across days to log several at once."}
        </T>
      ) : null}
      {view === "year" && (keyCountries.length > 0 || keyHabits.length > 0) ? (
        <View style={{ paddingHorizontal: 2, paddingBottom: 12, gap: 5 }}>
          {keyCountries.length > 0 ? (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: 12,
                rowGap: 5,
              }}
            >
              {keyCountries.map((x) => (
                <View
                  key={x.code}
                  style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
                >
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 3,
                      backgroundColor: tint(x.color),
                      borderWidth: 1,
                      borderColor: x.color,
                    }}
                  />
                  <T size={12.5} color={c.muted}>
                    {countryShortName(x.code)}
                  </T>
                </View>
              ))}
            </View>
          ) : null}
          {keyHabits.length > 0 ? (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: 12,
                rowGap: 5,
              }}
            >
              {keyHabits.map((h) => (
                <View
                  key={h.id}
                  style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
                >
                  <Dot color={h.color} ring={h.kind === "avoid"} size={8} />
                  <T size={12.5} color={c.muted}>
                    {h.name}
                  </T>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      <View
        onLayout={(e) => {
          calendarTop.current = e.nativeEvent.layout.y;
          place();
        }}
      >
        {view === "year" ? (
          <YearCalendar
            year={year}
            today={today}
            mode={mode}
            picking={picking}
          />
        ) : (
          <MonthGrid
            year={year}
            month={month}
            today={today}
            look={look}
            picking={picking}
          />
        )}
      </View>
      <YearPicker
        open={yearPicker}
        onClose={() => setYearPicker(false)}
        year={year}
        currentYear={now.year}
        onPick={setYear}
      />
    </Screen>
  );
}
