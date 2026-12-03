import type { ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";

import type { ISODate } from "@dotyear/core";
import { dateParts, MONTHS_SHORT } from "@dotyear/core";

import type { LookFn, YearMode } from "./calendars";
import { MonthGrid, YearCalendar } from "./calendars";
import { ChevronLeft, ChevronRight } from "./icons";
import { LogSheet } from "./log";
import { useDayPicking } from "./picking";
import { Seg } from "./primitives";

/** Year or month calendar for one habit or country, tap a day to log it. */
export function DetailCalendar({
  today,
  mode,
  look,
  single,
}: {
  today: ISODate;
  mode: YearMode;
  look: LookFn;
  single: {
    kind: "hits" | "country";
    color: string;
    has: (date: ISODate) => boolean;
  };
}) {
  const now = dateParts(today);
  const [view, setView] = useState<"year" | "month">("year");
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const picking = useDayPicking(false);
  // Switching view changes the calendar's height. Keep its header (and the
  // finger on it) where it was by scrolling the page by the difference.
  const header = useRef<HTMLDivElement>(null);
  const headerTop = useRef<number | null>(null);
  const switchView = (v: "year" | "month") => {
    headerTop.current = header.current?.getBoundingClientRect().top ?? null;
    setView(v);
  };
  useLayoutEffect(() => {
    const before = headerTop.current;
    const el = header.current;
    headerTop.current = null;
    if (before === null || !el) return;
    const scroller = el.closest(".overflow-y-auto");
    if (scroller) scroller.scrollTop += el.getBoundingClientRect().top - before;
  }, [view]);
  const shift = (delta: number) => {
    const m = month - 1 + delta;
    setYear(year + Math.floor(m / 12));
    setMonth((((m % 12) + 12) % 12) + 1);
  };
  const nav = (
    onPrev: () => void,
    onNext: () => void,
    label: string,
  ): ReactNode => (
    <>
      <button
        type="button"
        aria-label={`Previous ${label}`}
        onClick={onPrev}
        className="border-line bg-surface grid size-8 place-items-center rounded-full border"
      >
        <ChevronLeft className="size-[15px]" />
      </button>
      <button
        type="button"
        aria-label={`Next ${label}`}
        onClick={onNext}
        className="border-line bg-surface grid size-8 place-items-center rounded-full border"
      >
        <ChevronRight className="size-[15px]" />
      </button>
    </>
  );
  return (
    <>
      <div
        ref={header}
        className="mt-3.5 mb-2 flex items-center justify-between gap-2"
      >
        <div className="display text-[22px] font-bold">
          {view === "month" && `${MONTHS_SHORT[month - 1]} `}
          {year}
        </div>
        <div className="flex items-center gap-1.5">
          <Seg
            small
            options={[
              { value: "year", label: "Year" },
              { value: "month", label: "Month" },
            ]}
            value={view}
            onChange={switchView}
          />
          {view === "year"
            ? nav(
                () => setYear(year - 1),
                () => setYear(year + 1),
                "year",
              )
            : nav(
                () => shift(-1),
                () => shift(1),
                "month",
              )}
        </div>
      </div>
      {view === "year" ? (
        <YearCalendar year={year} today={today} mode={mode} picking={picking} />
      ) : (
        // Room below the month so the page never has to scroll back up when
        // switching from the (taller) year.
        <div className="min-h-[calc(100dvh-140px)]">
          <MonthGrid
            year={year}
            month={month}
            today={today}
            look={look}
            picking={picking}
            single={single}
          />
        </div>
      )}
      <LogSheet
        selection={picking.selection}
        today={today}
        onClose={picking.clear}
        dragging={picking.dragging}
      />
    </>
  );
}
