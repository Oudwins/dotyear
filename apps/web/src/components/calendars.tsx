import type { CSSProperties } from "react";
import { memo } from "react";

import type { DayLook, ISODate } from "@dotyear/core";
import {
  addDays,
  countryShortName,
  dateParts,
  daysInMonth,
  isoDate,
  monthCells,
  MONTHS_SHORT,
  weekday,
  WEEKDAY_LETTERS,
  WEEKDAYS_SHORT,
} from "@dotyear/core";

import type { DayPicking } from "./picking";
import { dayAttrs } from "./picking";
import { cx, Dot, Flag } from "./primitives";

/** What a day looks like on the "everything" calendars. */
export type LookFn = (date: ISODate) => DayLook;

export type YearMode =
  | { kind: "all"; look: LookFn }
  | { kind: "hits"; color: string; has: (date: ISODate) => boolean }
  | { kind: "country"; tint: string; has: (date: ISODate) => boolean };

function placesBackground(look: DayLook) {
  const [a, b] = look.places;
  if (a && b) return `linear-gradient(135deg, ${a.tint} 50%, ${b.tint} 50%)`;
  return a?.tint;
}

/** Twelve small months. Backgrounds show places, dots show habits. */
export function YearCalendar({
  year,
  today,
  mode,
  picking,
  columns = 2,
}: {
  year: number;
  today: ISODate;
  mode: YearMode;
  picking?: DayPicking;
  columns?: number;
}) {
  return (
    <div
      className="grid gap-x-[18px] gap-y-4 select-none"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        touchAction: picking ? "pan-y" : undefined,
      }}
      {...picking?.gridProps}
    >
      {MONTHS_SHORT.map((name, i) => (
        <YearMonth
          key={name}
          name={name}
          year={year}
          month={i + 1}
          today={today}
          mode={mode}
          interactive={picking !== undefined}
          picked={picking?.pickedIn(year, i + 1) ?? ""}
        />
      ))}
    </div>
  );
}

/** One small month. Memoized: picking days elsewhere doesn't redraw it. */
const YearMonth = memo(function YearMonth({
  name,
  year,
  month,
  today,
  mode,
  interactive,
  picked,
}: {
  name: string;
  year: number;
  month: number;
  today: ISODate;
  mode: YearMode;
  interactive: boolean;
  picked: string;
}) {
  const { year: thisYear, month: thisMonth } = dateParts(today);
  const tall = mode.kind === "all";
  const pickedDays = new Set(picked ? picked.split(",") : []);
  const first = isoDate(year, month, 1);
  const lead = weekday(first);
  const dim = daysInMonth(year, month);
  return (
    <div key={name} data-month={month} className="scroll-mt-16">
      <div
        className={cx(
          "display mb-[5px] ml-[3px] text-[14.5px] font-bold tracking-normal",
          year === thisYear && month === thisMonth && "text-accent",
        )}
      >
        {name}
      </div>
      <div className="grid grid-cols-7 gap-y-px">
        {WEEKDAY_LETTERS.map((w, k) => (
          <span
            key={`w${k}`}
            className="text-faint grid h-4 place-items-center text-[9.5px] font-bold"
          >
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, k) => (
          <span key={`l${k}`} />
        ))}
        {Array.from({ length: dim }, (_, k) => {
          const day = k + 1;
          const date = isoDate(year, month, day);
          const col = (lead + k) % 7;
          const future = date > today;
          const isPicked = pickedDays.has(date);
          let style: CSSProperties = {};
          let inner = null;
          let hit = false;
          let bold = false;
          if (mode.kind === "all") {
            const look = mode.look(date);
            style.background = placesBackground(look);
            if (look.habits.length)
              inner = (
                <span className="absolute inset-x-0 bottom-0.5 flex justify-center gap-0.5">
                  {look.habits.slice(0, 4).map((h) => (
                    <Dot key={h.id} color={h.color} ring={h.ring} size={4} />
                  ))}
                </span>
              );
          } else if (mode.kind === "hits") {
            hit = mode.has(date);
          } else if (mode.has(date)) {
            const prev = day > 1 && col > 0 && mode.has(addDays(date, -1));
            const next = day < dim && col < 6 && mode.has(addDays(date, 1));
            style = {
              background: mode.tint,
              borderRadius: `${prev ? 0 : 4}px ${next ? 0 : 4}px ${next ? 0 : 4}px ${prev ? 0 : 4}px`,
            };
            bold = true;
          }
          // Planned days look like logged ones, faded.
          const planned =
            future &&
            (hit || bold || style.background !== undefined || !!inner);
          if (planned && !isPicked) style.opacity = 0.55;
          if (isPicked) style.boxShadow = "inset 0 0 0 2px var(--accent)";
          return (
            <span
              key={date}
              {...(interactive ? dayAttrs(date) : {})}
              className={cx(
                "tabular relative grid justify-items-center rounded-[3px] text-[11px]",
                tall
                  ? "h-[27px] content-start pt-0.5"
                  : "h-[22px] place-items-center",
                future && !planned ? "text-[#C3CBCF]" : "text-ink",
                bold && "font-bold",
                interactive && "cursor-pointer",
              )}
              style={style}
            >
              {hit ? (
                <span
                  className="grid size-[22px] place-items-center rounded-full font-bold text-white"
                  style={{
                    background: mode.kind === "hits" ? mode.color : undefined,
                  }}
                >
                  {day}
                </span>
              ) : date === today ? (
                <span
                  className="grid size-[22px] place-items-center rounded-full font-extrabold"
                  style={{ boxShadow: "inset 0 0 0 1.5px var(--ink)" }}
                >
                  {day}
                </span>
              ) : (
                // Plain days are just text: one element per day keeps a
                // whole year cheap to lay out.
                day
              )}
              {inner}
            </span>
          );
        })}
      </div>
    </div>
  );
});

/** Phone month grid: dots for habits, a band for where you were. */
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
  /** Single-thing mode for detail pages: a color for hits, or a tint for days in a country. */
  single?: {
    kind: "hits" | "country";
    color: string;
    has: (date: ISODate) => boolean;
  };
}) {
  const cells = monthCells(year, month);
  return (
    <div className="bg-surface rounded-[20px] px-2 pt-2.5 pb-2 select-none">
      <div className="text-faint grid grid-cols-7 pb-1.5 text-center text-xs font-bold">
        {WEEKDAY_LETTERS.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      <div
        className="grid grid-cols-7 gap-y-0.5"
        style={{ touchAction: picking ? "none" : undefined }}
        {...picking?.gridProps}
      >
        {cells.map(({ date, inMonth }, k) => {
          const future = date > today;
          const l = look(date);
          const picked = picking?.isPicked(date) ?? false;
          const prevPicked =
            k % 7 !== 0 && (picking?.isPicked(addDays(date, -1)) ?? false);
          const nextPicked =
            k % 7 !== 6 && (picking?.isPicked(addDays(date, 1)) ?? false);
          const [a, b] = l.places;
          const style: CSSProperties = {};
          if (picked) {
            style.background = "var(--accentSoft)";
            style.borderRadius = `${prevPicked ? 0 : 12}px ${nextPicked ? 0 : 12}px ${nextPicked ? 0 : 12}px ${prevPicked ? 0 : 12}px`;
          } else if (a && b && inMonth && !single) {
            style.background = `linear-gradient(135deg, ${a.tint} 0 50%, ${b.tint} 50% 100%)`;
          }
          const hit = single?.kind === "hits" && single.has(date);
          const inCountry = single?.kind === "country" && single.has(date);
          if (inCountry && !picked) style.background = single.color;
          // Planned days look like logged ones, faded.
          const planned =
            future &&
            !picked &&
            (single ? hit || inCountry : l.places.length + l.habits.length > 0);
          if (planned) style.opacity = 0.55;
          const end = picked && (!prevPicked || !nextPicked);
          const bandStart =
            a &&
            !(k % 7 === 0) &&
            look(addDays(date, -1)).places.some((p) => p.code === a.code);
          const bandEnd =
            a &&
            !(k % 7 === 6) &&
            look(addDays(date, 1)).places.some((p) => p.code === a.code);
          return (
            <div
              key={date}
              {...(picking ? dayAttrs(date) : {})}
              className={cx(
                "relative flex h-[50px] flex-col items-center rounded-xl pt-[5px]",
                picking && "cursor-pointer",
              )}
              style={style}
            >
              <span
                className={cx(
                  "tabular grid size-[30px] place-items-center rounded-full text-[15px]",
                  !inMonth && "text-[#C2CACE]",
                  (date === today || hit || inCountry) && "font-bold",
                  future && inMonth && !planned && "text-faint",
                )}
                style={
                  end
                    ? {
                        background: "var(--accent)",
                        color: "#fff",
                        fontWeight: 700,
                      }
                    : hit
                      ? { background: single.color, color: "#fff" }
                      : date === today
                        ? { boxShadow: "inset 0 0 0 2px var(--ink)" }
                        : undefined
                }
              >
                {dateParts(date).day}
              </span>
              {!single && (
                <span className="mt-[3px] flex h-1.5 gap-[3px]">
                  {l.habits.slice(0, 4).map((h) => (
                    <Dot key={h.id} color={h.color} ring={h.ring} size={6} />
                  ))}
                </span>
              )}
              {!single && a && b && inMonth && (
                <span className="absolute inset-x-0 bottom-px flex justify-center gap-[3px]">
                  <Flag code={a.code} size={10} />
                  <Flag code={b.code} size={10} />
                </span>
              )}
              {!single && a && !b && (
                <span
                  className="absolute bottom-0.5 h-1"
                  style={{
                    background: a.color,
                    opacity: inMonth ? 0.9 : 0.35,
                    left: bandStart ? 0 : 4,
                    right: bandEnd ? 0 : 4,
                    borderRadius: `${bandStart ? 0 : 4}px ${bandEnd ? 0 : 4}px ${bandEnd ? 0 : 4}px ${bandStart ? 0 : 4}px`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Desktop month: big cells with habit names and labelled stays. */
export function DesktopMonth({
  year,
  month,
  today,
  look,
  picking,
}: {
  year: number;
  month: number;
  today: ISODate;
  look: LookFn;
  picking: DayPicking;
}) {
  const cells = monthCells(year, month);
  return (
    <div className="bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] select-none">
      <div className="border-line text-faint grid grid-cols-7 border-b pt-3 pb-2 text-xs font-bold">
        {WEEKDAYS_SHORT.map((w) => (
          <span key={w} className="pl-3">
            {w}
          </span>
        ))}
      </div>
      <div
        className="grid flex-1 grid-cols-7"
        style={{ gridAutoRows: "1fr" }}
        {...picking.gridProps}
      >
        {cells.map(({ date, inMonth }, k) => {
          const future = date > today;
          const l = look(date);
          const [a, b] = l.places;
          const picked = picking.isPicked(date);
          const prev = k % 7 === 0 ? null : look(addDays(date, -1));
          const next = k % 7 === 6 ? null : look(addDays(date, 1));
          // Planned days look like logged ones, faded.
          const planned = future && l.places.length + l.habits.length > 0;
          const start =
            a &&
            !b &&
            !(prev?.places.length === 1 && prev.places[0]?.code === a.code);
          const end = a && !b && !next?.places.some((p) => p.code === a.code);
          return (
            <div
              key={date}
              {...dayAttrs(date)}
              className={cx(
                "border-line relative flex min-h-0 cursor-pointer flex-col gap-[5px] border-r border-b px-2.5 py-2 [&:nth-child(7n)]:border-r-0",
                k >= cells.length - 7 && "border-b-0",
                !inMonth && "bg-[#FAFBFB]",
                planned && "*:opacity-55",
              )}
              style={
                picked
                  ? { boxShadow: "inset 0 0 0 2px var(--accent)", zIndex: 1 }
                  : undefined
              }
            >
              <span
                className={cx(
                  "tabular -ml-[5px] grid size-[26px] place-items-center rounded-full text-sm",
                  inMonth ? "font-bold" : "font-normal text-[#C2CACE]",
                )}
                style={
                  date === today
                    ? { boxShadow: "inset 0 0 0 2px var(--ink)" }
                    : undefined
                }
              >
                {dateParts(date).day}
              </span>
              <div className="flex min-w-0 flex-col gap-[3px] overflow-hidden">
                {l.habits.map((h) => (
                  <span
                    key={h.id}
                    className="flex min-w-0 items-center gap-[5px] text-[11px] whitespace-nowrap"
                  >
                    <Dot color={h.color} ring={h.ring} size={7} />
                    <span className="truncate">{h.name}</span>
                  </span>
                ))}
              </div>
              {a && b && (
                <span
                  className="absolute inset-x-0 bottom-1.5 flex h-[18px] items-center justify-between px-1.5"
                  style={{
                    background: `linear-gradient(90deg, ${a.tint} 0 50%, ${b.tint} 50%)`,
                    opacity: inMonth ? 1 : 0.5,
                  }}
                >
                  <Flag code={a.code} size={12} />
                  <Flag code={b.code} size={12} />
                </span>
              )}
              {a && !b && (
                <span
                  className="absolute bottom-1.5 flex h-[18px] items-center gap-[5px] overflow-visible pl-2.5 text-[11px] font-bold whitespace-nowrap"
                  style={{
                    background: a.tint,
                    color: a.color,
                    left: start ? 6 : 0,
                    right: end ? 6 : 0,
                    borderRadius: `${start ? 6 : 0}px ${end ? 6 : 0}px ${end ? 6 : 0}px ${start ? 6 : 0}px`,
                    zIndex: start ? 2 : undefined,
                    opacity: inMonth ? 1 : 0.5,
                  }}
                >
                  {start && (
                    <>
                      <Flag code={a.code} size={12} />
                      {countryShortName(a.code)}
                    </>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
