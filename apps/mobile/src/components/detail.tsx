import { useState } from "react";
import { useWindowDimensions, View } from "react-native";

import type { ISODate } from "@dotyear/core";
import { dateParts, MONTHS_SHORT } from "@dotyear/core";

import type { LookFn, YearMode } from "./calendars";
import type { DayPicking } from "./picking";
import { c } from "~/lib/theme";
import { MonthGrid, YearCalendar } from "./calendars";
import { ChevronLeft, ChevronRight } from "./icons";
import { Press, Seg, T } from "./ui";

export const chevronStyle = {
  width: 32,
  height: 32,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: c.line,
  backgroundColor: c.surface,
  alignItems: "center",
  justifyContent: "center",
} as const;

export function Chevrons({
  onPrev,
  onNext,
  label,
}: {
  onPrev: () => void;
  onNext: () => void;
  label: string;
}) {
  return (
    <>
      <Press
        accessibilityLabel={`Previous ${label}`}
        onPress={onPrev}
        style={chevronStyle}
      >
        <ChevronLeft size={15} color={c.ink} />
      </Press>
      <Press
        accessibilityLabel={`Next ${label}`}
        onPress={onNext}
        style={chevronStyle}
      >
        <ChevronRight size={15} color={c.ink} />
      </Press>
    </>
  );
}

/** Year or month calendar for one habit or country; tap a day to log it. */
export function DetailCalendar({
  today,
  mode,
  look,
  single,
  picking,
}: {
  today: ISODate;
  mode: YearMode;
  look: LookFn;
  single: {
    kind: "hits" | "country";
    color: string;
    has: (date: ISODate) => boolean;
  };
  picking: DayPicking;
}) {
  const now = dateParts(today);
  const { width } = useWindowDimensions();
  const [view, setView] = useState<"year" | "month">("year");
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const shift = (delta: number) => {
    const m = month - 1 + delta;
    setYear(year + Math.floor(m / 12));
    setMonth((((m % 12) + 12) % 12) + 1);
  };
  return (
    <>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          // On narrow phones the controls drop below the title instead of clipping.
          flexWrap: "wrap",
          gap: 8,
          marginTop: 14,
          marginBottom: 8,
        }}
      >
        <T f="display" size={width < 360 ? 18 : 22}>
          {view === "month" ? `${MONTHS_SHORT[month - 1]} ` : ""}
          {year}
        </T>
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
          {view === "year" ? (
            <Chevrons
              onPrev={() => setYear(year - 1)}
              onNext={() => setYear(year + 1)}
              label="year"
            />
          ) : (
            <Chevrons
              onPrev={() => shift(-1)}
              onNext={() => shift(1)}
              label="month"
            />
          )}
        </View>
      </View>
      {view === "year" ? (
        // Detail pages show the year from January, so draw that first.
        <YearCalendar
          year={year}
          today={today}
          mode={mode}
          picking={picking}
          focusMonth={1}
        />
      ) : (
        <MonthGrid
          year={year}
          month={month}
          today={today}
          look={look}
          picking={picking}
          single={single}
        />
      )}
    </>
  );
}
