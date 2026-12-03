import type { ViewStyle } from "react-native";
import { memo, useEffect, useState } from "react";
import { InteractionManager, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import type { DayLook, ISODate } from "@dotyear/core";
import {
  addDays,
  dateParts,
  daysInMonth,
  isoDate,
  monthCells,
  MONTHS_SHORT,
  weekday,
  WEEKDAY_LETTERS,
} from "@dotyear/core";

import type { DayPicking } from "./picking";
import { c } from "~/lib/theme";
import { useGridGesture } from "./picking";
import { Dot, Flag, T } from "./ui";

export type LookFn = (date: ISODate) => DayLook;

export type YearMode =
  | { kind: "all"; look: LookFn }
  | { kind: "hits"; color: string; has: (date: ISODate) => boolean }
  | { kind: "country"; tint: string; has: (date: ISODate) => boolean };

/**
 * Two tints split diagonally, as a background behind a day. Drawn with two
 * borders of an empty view: no SVG and no layout pass.
 */
function Split({
  a,
  b,
  w,
  h,
  radius = 3,
}: {
  a: string;
  b: string;
  w: number;
  h: number;
  radius?: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: w,
        height: h,
        borderRadius: radius,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: 0,
          height: 0,
          borderTopWidth: h,
          borderRightWidth: w,
          borderTopColor: a,
          borderRightColor: b,
        }}
      />
    </View>
  );
}

const circle = {
  width: 22,
  height: 22,
  borderRadius: 11,
  alignItems: "center",
  justifyContent: "center",
} as const;
const hitCircle = (mode: YearMode) => ({
  ...circle,
  backgroundColor: mode.kind === "hits" ? mode.color : undefined,
});
const todayRing = (tall: boolean) => ({
  ...circle,
  borderWidth: 1.5,
  borderColor: c.ink,
  marginTop: tall ? -2 : 0,
});

const ROW_GAP = 1;
const TITLE_H = 20;
const TITLE_GAP = 5;
const WEEK_H = 16;
const COL_GAP = 18;
const PAIR_GAP = 16;

const MonthBlock = memo(
  function MonthBlock({
    year,
    month,
    today,
    mode,
    picked,
    cellW,
  }: {
    year: number;
    month: number;
    today: ISODate;
    mode: YearMode;
    cellW: number;
    /** Picked days in this month, so a month only redraws when its pick changes. */
    pickedKey: string;
    picked: Set<ISODate> | undefined;
  }) {
    const first = isoDate(year, month, 1);
    const lead = weekday(first);
    const dim = daysInMonth(year, month);
    const now = dateParts(today);
    const tall = mode.kind === "all";
    const cellH = tall ? 27 : 22;
    return (
      <View>
        <T
          f="display"
          size={14.5}
          color={year === now.year && month === now.month ? c.accent : c.ink}
          style={{
            height: TITLE_H,
            lineHeight: TITLE_H,
            marginBottom: TITLE_GAP,
            marginLeft: 3,
          }}
        >
          {MONTHS_SHORT[month - 1]}
        </T>
        <View style={{ flexDirection: "row" }}>
          {WEEKDAY_LETTERS.map((w, k) => (
            <T
              key={k}
              f="bodyBold"
              size={9.5}
              color={c.faint}
              style={{
                width: `${100 / 7}%`,
                textAlign: "center",
                height: WEEK_H,
                lineHeight: WEEK_H,
              }}
            >
              {w}
            </T>
          ))}
        </View>
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", rowGap: ROW_GAP }}
        >
          {Array.from({ length: lead }, (_, k) => (
            <View
              key={`l${k}`}
              style={{ width: `${100 / 7}%`, height: cellH }}
            />
          ))}
          {Array.from({ length: dim }, (_, k) => {
            const day = k + 1;
            const date = isoDate(year, month, day);
            const col = (lead + k) % 7;
            const future = date > today;
            const style: ViewStyle = {
              width: `${100 / 7}%`,
              height: cellH,
              alignItems: "center",
              borderRadius: 3,
            };
            let bg: { a: string; b?: string } | null = null;
            let dots: DayLook["habits"] = [];
            let hit = false;
            let bold = false;
            if (mode.kind === "all") {
              const look = mode.look(date);
              if (look.places[0])
                bg = { a: look.places[0].tint, b: look.places[1]?.tint };
              dots = look.habits;
            } else if (mode.kind === "hits") {
              hit = mode.has(date);
            } else if (mode.has(date)) {
              const prev = day > 1 && col > 0 && mode.has(addDays(date, -1));
              const next = day < dim && col < 6 && mode.has(addDays(date, 1));
              style.backgroundColor = mode.tint;
              style.borderTopLeftRadius = style.borderBottomLeftRadius = prev
                ? 0
                : 4;
              style.borderTopRightRadius = style.borderBottomRightRadius = next
                ? 0
                : 4;
              bold = true;
            }
            if (bg && !bg.b) style.backgroundColor = bg.a;
            const isPicked = picked?.has(date);
            if (isPicked) {
              style.borderWidth = 2;
              style.borderColor = c.accent;
            }
            // Planned days look like logged ones, faded.
            const planned = future && (hit || bold || !!bg || dots.length > 0);
            if (planned && !isPicked) style.opacity = 0.55;
            const isToday = date === today;
            // Only days that need a circle get a wrapper view.
            const label = (
              <T
                f={hit || bold || isToday ? "bodyBold" : "body"}
                size={11}
                color={hit ? "#fff" : future && !planned ? "#C3CBCF" : c.ink}
              >
                {day}
              </T>
            );
            return (
              <View
                key={date}
                style={[
                  style,
                  {
                    justifyContent: tall ? "flex-start" : "center",
                    paddingTop: tall ? 2 : 0,
                  },
                ]}
              >
                {bg?.b && cellW > 0 ? (
                  <Split a={bg.a} b={bg.b} w={cellW} h={cellH} />
                ) : null}
                {hit || isToday ? (
                  <View style={hit ? hitCircle(mode) : todayRing(tall)}>
                    {label}
                  </View>
                ) : (
                  label
                )}
                {dots.length > 0 && (
                  <View
                    style={{
                      position: "absolute",
                      bottom: 2,
                      left: 0,
                      right: 0,
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 2,
                    }}
                  >
                    {dots.slice(0, 4).map((h) => (
                      <Dot key={h.id} color={h.color} ring={h.ring} size={4} />
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  },
  // Redraw a month only when its own picked days change.
  (a, b) =>
    a.year === b.year &&
    a.month === b.month &&
    a.today === b.today &&
    a.mode === b.mode &&
    a.cellW === b.cellW &&
    a.pickedKey === b.pickedKey,
);

/** How far down the year calendar a day's row starts, to scroll it into view. */
export function yearCalendarOffset(
  year: number,
  date: ISODate,
  kind: YearMode["kind"],
) {
  const cellH = (kind === "all" ? 27 : 22) + ROW_GAP;
  const weeks = (m: number) =>
    Math.ceil((weekday(isoDate(year, m, 1)) + daysInMonth(year, m)) / 7);
  const { month, day } = dateParts(date);
  const pair = Math.floor((month - 1) / 2);
  let top = 0;
  for (let p = 0; p < pair; p++)
    top +=
      TITLE_H +
      TITLE_GAP +
      WEEK_H +
      // Rows have a gap between them, not after the last one.
      Math.max(weeks(p * 2 + 1), weeks(p * 2 + 2)) * cellH -
      ROW_GAP +
      PAIR_GAP;
  const row = Math.floor((weekday(isoDate(year, month, 1)) + day - 1) / 7);
  return top + TITLE_H + TITLE_GAP + WEEK_H + row * cellH;
}

/** How far down the year calendar a month's title starts. */
export function yearMonthOffset(
  year: number,
  month: number,
  kind: YearMode["kind"],
) {
  return (
    yearCalendarOffset(year, isoDate(year, month, 1), kind) -
    (TITLE_H + TITLE_GAP + WEEK_H)
  );
}

/** How far down the month grid a day's row starts. */
export function monthGridOffset(year: number, month: number, date: ISODate) {
  const index = monthCells(year, month).findIndex((cell) => cell.date === date);
  return 34 + Math.max(0, Math.floor(index / 7)) * 52;
}

/** Twelve small months, two per row. Hold and drag to pick several days. */
export function YearCalendar({
  year,
  today,
  mode,
  picking,
  focusMonth,
}: {
  year: number;
  today: ISODate;
  mode: YearMode;
  picking?: DayPicking;
  /** The month the screen opens on, drawn first. Defaults to this month. */
  focusMonth?: number;
}) {
  const [width, setWidth] = useState(0);
  const cellH = mode.kind === "all" ? 27 : 22;
  const weeks = (month: number) =>
    Math.ceil(
      (weekday(isoDate(year, month, 1)) + daysInMonth(year, month)) / 7,
    );
  // Months near the one in view render first; the rest fill in once the
  // screen has settled, in spacers of the exact same height (no shift).
  const { year: thisYear, month: thisMonth } = dateParts(today);
  const focusPair = Math.floor(
    ((focusMonth ?? (year === thisYear ? thisMonth : 1)) - 1) / 2,
  );
  const [full, setFull] = useState(false);
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => setFull(true));
    return () => task.cancel();
  }, []);
  const pairHeight = (pair: number) => {
    const rows = Math.max(weeks(pair * 2 + 1), weeks(pair * 2 + 2));
    return TITLE_H + TITLE_GAP + WEEK_H + rows * cellH + (rows - 1) * ROW_GAP;
  };

  // Every size is fixed, so a point maps to a day without measuring.
  const hit = (x: number, y: number): ISODate | null => {
    if (!width) return null;
    const colW = (width - COL_GAP) / 2;
    const side = x < colW ? 0 : x > colW + COL_GAP ? 1 : -1;
    if (side < 0) return null;
    let top = 0;
    for (let pair = 0; pair < 6; pair++) {
      const rows = Math.max(weeks(pair * 2 + 1), weeks(pair * 2 + 2));
      const gridTop = top + TITLE_H + TITLE_GAP + WEEK_H;
      // Rows have a gap between them, not after the last one.
      const bottom = gridTop + rows * (cellH + ROW_GAP) - ROW_GAP;
      if (y < bottom) {
        // Days not drawn yet can't be picked.
        if (!full && Math.abs(pair - focusPair) > 1) return null;
        const month = pair * 2 + 1 + side;
        const row = Math.floor((y - gridTop) / (cellH + ROW_GAP));
        const col = Math.floor(((x - side * (colW + COL_GAP)) / colW) * 7);
        const day = row * 7 + col - weekday(isoDate(year, month, 1)) + 1;
        if (row < 0 || day < 1 || day > daysInMonth(year, month)) return null;
        const date = isoDate(year, month, day);
        return date;
      }
      top = bottom + PAIR_GAP;
    }
    return null;
  };
  const gesture = useGridGesture(hit, picking, true);

  const content = (
    <View
      style={{ gap: PAIR_GAP }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {[0, 1, 2, 3, 4, 5].map((pair) =>
        !full && Math.abs(pair - focusPair) > 1 ? (
          <View key={pair} style={{ height: pairHeight(pair) }} />
        ) : (
          <View key={pair} style={{ flexDirection: "row", gap: COL_GAP }}>
            {[1, 2].map((k) => {
              const month = pair * 2 + k;
              const prefix = isoDate(year, month, 1).slice(0, 8);
              return (
                <View key={month} style={{ flex: 1 }}>
                  <MonthBlock
                    year={year}
                    month={month}
                    today={today}
                    mode={mode}
                    pickedKey={
                      picking
                        ? picking.selection
                            .filter((d) => d.startsWith(prefix))
                            .join()
                        : ""
                    }
                    picked={picking?.picked}
                    cellW={width ? (width - COL_GAP) / 2 / 7 : 0}
                  />
                </View>
              );
            })}
          </View>
        ),
      )}
    </View>
  );
  return picking ? (
    <GestureDetector gesture={gesture}>{content}</GestureDetector>
  ) : (
    content
  );
}

/** Phone month grid: dots for habits, a band for where you were. Drag to pick a range. */
export function MonthGrid({
  year,
  month,
  today,
  look,
  picking,
  single,
}: {
  year: number;
  month: number;
  today: ISODate;
  look: LookFn;
  picking?: DayPicking;
  single?: {
    kind: "hits" | "country";
    color: string;
    has: (date: ISODate) => boolean;
  };
}) {
  const cells = monthCells(year, month);
  const [w, setW] = useState(0);
  const CELL_H = 50;
  const hit = (x: number, y: number) => {
    if (!w) return null;
    const col = Math.min(6, Math.max(0, Math.floor((x / w) * 7)));
    const row = Math.floor(y / (CELL_H + 2));
    const cell = cells[row * 7 + col];
    return cell?.date ?? null;
  };
  const gesture = useGridGesture(hit, picking, false);
  const isPicked = (d: ISODate) => picking?.picked.has(d) ?? false;

  const grid = (
    <View
      style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 2 }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      {cells.map(({ date, inMonth }, k) => {
        const future = date > today;
        const l = look(date);
        const picked = isPicked(date);
        const prevPicked = k % 7 !== 0 && isPicked(addDays(date, -1));
        const nextPicked = k % 7 !== 6 && isPicked(addDays(date, 1));
        const [a, b] = l.places;
        const hitDay = single?.kind === "hits" && single.has(date);
        const inCountry = single?.kind === "country" && single.has(date);
        // Planned days look like logged ones, faded.
        const planned =
          future &&
          !picked &&
          (single
            ? hitDay || inCountry
            : l.places.length + l.habits.length > 0);
        // Range ends get a filled circle; row breaks only round the band.
        const end =
          picked &&
          (!isPicked(addDays(date, -1)) || !isPicked(addDays(date, 1)));
        const style: ViewStyle = {
          width: `${100 / 7}%`,
          height: CELL_H,
          alignItems: "center",
          paddingTop: 5,
          borderRadius: 12,
        };
        if (picked) {
          style.backgroundColor = c.accentSoft;
          style.borderTopLeftRadius = style.borderBottomLeftRadius = prevPicked
            ? 0
            : 12;
          style.borderTopRightRadius = style.borderBottomRightRadius =
            nextPicked ? 0 : 12;
        } else if (inCountry) style.backgroundColor = single.color;
        if (planned) style.opacity = 0.55;
        const continuesLeft =
          a &&
          k % 7 !== 0 &&
          look(addDays(date, -1)).places.some((p) => p.code === a.code);
        const continuesRight =
          a &&
          k % 7 !== 6 &&
          look(addDays(date, 1)).places.some((p) => p.code === a.code);
        const isToday = date === today;
        return (
          <View key={date} style={style}>
            {!picked && a && b && inMonth && !single ? (
              <Split a={a.tint} b={b.tint} w={w / 7} h={CELL_H} radius={12} />
            ) : null}
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: end
                  ? c.accent
                  : hitDay
                    ? single.color
                    : undefined,
                borderWidth: isToday && !end && !hitDay ? 2 : 0,
                borderColor: c.ink,
              }}
            >
              <T
                f={end || hitDay || isToday || inCountry ? "bodyBold" : "body"}
                color={
                  end || hitDay
                    ? "#fff"
                    : !inMonth
                      ? c.outDay
                      : future && !planned
                        ? c.faint
                        : c.ink
                }
              >
                {dateParts(date).day}
              </T>
            </View>
            {!single && (
              <View
                style={{
                  flexDirection: "row",
                  gap: 3,
                  height: 6,
                  marginTop: 3,
                }}
              >
                {l.habits.slice(0, 4).map((h) => (
                  <Dot key={h.id} color={h.color} ring={h.ring} size={6} />
                ))}
              </View>
            )}
            {!single && a && b && inMonth && (
              <View
                style={{
                  position: "absolute",
                  bottom: -1,
                  flexDirection: "row",
                  gap: 2,
                }}
              >
                <Flag code={a.code} size={9} />
                <Flag code={b.code} size={9} />
              </View>
            )}
            {!single && a && !b && (
              <View
                style={{
                  position: "absolute",
                  bottom: 2,
                  height: 4,
                  left: continuesLeft ? 0 : 4,
                  right: continuesRight ? 0 : 4,
                  backgroundColor: a.color,
                  opacity: inMonth ? 0.9 : 0.35,
                  borderTopLeftRadius: continuesLeft ? 0 : 4,
                  borderBottomLeftRadius: continuesLeft ? 0 : 4,
                  borderTopRightRadius: continuesRight ? 0 : 4,
                  borderBottomRightRadius: continuesRight ? 0 : 4,
                }}
              />
            )}
          </View>
        );
      })}
    </View>
  );

  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 20,
        paddingHorizontal: 8,
        paddingTop: 10,
        paddingBottom: 8,
      }}
    >
      <View style={{ flexDirection: "row", paddingBottom: 6 }}>
        {WEEKDAY_LETTERS.map((d, i) => (
          <T
            key={i}
            f="bodyBold"
            size={12}
            color={c.faint}
            style={{ flex: 1, textAlign: "center" }}
          >
            {d}
          </T>
        ))}
      </View>
      {picking ? (
        <GestureDetector gesture={gesture}>{grid}</GestureDetector>
      ) : (
        grid
      )}
    </View>
  );
}
