import type { ScrollView } from "react-native-gesture-handler";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";

import type { ISODate } from "@dotyear/core";
import {
  countryShortName,
  dateParts,
  dayLook,
  MONTHS_SHORT,
  tint,
} from "@dotyear/core";

import {
  MonthGrid,
  monthGridOffset,
  YearCalendar,
  yearCalendarOffset,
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
  const titleSize = width < 360 ? 21 : 26;
  const now = dateParts(today);
  const [view, setView] = useState<"year" | "month">("year");
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [yearPicker, setYearPicker] = useState(false);
  const picking = useDayPicking(today, true);
  const scrollRef = useRef<ScrollView>(null);
  const calendarTop = useRef(0);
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

  const look = useCallback(
    (date: ISODate) =>
      dayLook(snap.days.get(date), snap.countriesByCode, snap.habitsById),
    [snap],
  );
  const mode = useMemo(() => ({ kind: "all" as const, look }), [look]);
  const shift = (delta: number) => {
    const m = month - 1 + delta;
    setYear(year + Math.floor(m / 12));
    setMonth((((m % 12) + 12) % 12) + 1);
  };

  // The key names every country and habit shown this year.
  const yearDays = [...snap.days.values()].filter(
    (d) => dateParts(d.date).year === year,
  );
  const keyCountries = snap.countries.filter((x) =>
    yearDays.some((d) => d.places.includes(x.code)),
  );
  const keyHabits = snap.habits.filter((h) =>
    yearDays.some((d) => d.habits.includes(h.id)),
  );

  return (
    <Screen
      scrollRef={scrollRef}
      overlay={
        <LogSheet
          selection={picking.selection}
          today={today}
          onClose={picking.clear}
        />
      }
      contentStyle={
        picking.selection.length
          ? { paddingBottom: height * LOG_SHEET_SHARE }
          : undefined
      }
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginTop: 4,
          marginBottom: 10,
        }}
      >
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
          {view === "month" ? (
            <Chevrons
              onPrev={() => shift(-1)}
              onNext={() => shift(1)}
              label="month"
            />
          ) : null}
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
      <View onLayout={(e) => (calendarTop.current = e.nativeEvent.layout.y)}>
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
