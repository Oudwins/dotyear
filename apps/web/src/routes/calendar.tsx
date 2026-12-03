import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import {
  countryShortName,
  dateParts,
  dayLooks,
  formatLong,
  MONTHS,
  MONTHS_SHORT,
  selectionTitle,
  yearKey,
} from "@dotyear/core";

import { DesktopMonth, MonthGrid, YearCalendar } from "~/components/calendars";
import { ChevronLeft, ChevronRight } from "~/components/icons";
import { LogChecklist, LogSheet } from "~/components/log";
import { useDayPicking } from "~/components/picking";
import { cx, Dot, Seg } from "~/components/primitives";
import { YearButton, YearPicker } from "~/components/sheets";
import { Screen } from "~/components/shell";
import { useIsDesktop, useSnapshot, useToday } from "~/lib/hooks";

type View = "year" | "month";

export const Route = createFileRoute("/calendar")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { view?: View; year?: number; month?: number } => ({
    view: s.view === "year" || s.view === "month" ? s.view : undefined,
    year: typeof s.year === "number" ? s.year : undefined,
    month:
      typeof s.month === "number" && s.month >= 1 && s.month <= 12
        ? s.month
        : undefined,
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const desktop = useIsDesktop();
  const today = useToday();
  const snap = useSnapshot();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/calendar" });
  const now = dateParts(today);
  const view = search.view ?? (desktop ? "month" : "year");
  const year = search.year ?? now.year;
  const month = search.month ?? now.month;
  const [yearPicker, setYearPicker] = useState(false);
  const picking = useDayPicking(!desktop, desktop ? [today] : []);

  const look = dayLooks(snap);

  const go = (next: { view?: View; year?: number; month?: number }) =>
    void navigate({ search: (s) => ({ ...s, ...next }), replace: true });
  // The arrows step a month in Month view and a year in Year view, so the
  // header's controls are the same in both and nothing moves when switching.
  const shift = (delta: number) => {
    if (view === "year") return go({ year: year + delta });
    const m = month - 1 + delta;
    go({ year: year + Math.floor(m / 12), month: (((m % 12) + 12) % 12) + 1 });
  };
  const unit = view === "year" ? "year" : "month";
  const viewSeg = (
    <Seg
      small
      options={[
        { value: "year", label: "Year" },
        { value: "month", label: "Month" },
      ]}
      value={view}
      onChange={(v) => go({ view: v })}
    />
  );
  const chevrons = (
    <>
      <button
        type="button"
        aria-label={`Previous ${unit}`}
        onClick={() => shift(-1)}
        className="border-line bg-surface grid size-8 place-items-center rounded-full border"
      >
        <ChevronLeft className="size-[15px]" />
      </button>
      <button
        type="button"
        aria-label={`Next ${unit}`}
        onClick={() => shift(1)}
        className="border-line bg-surface grid size-8 place-items-center rounded-full border"
      >
        <ChevronRight className="size-[15px]" />
      </button>
    </>
  );

  // The key names every country and habit shown this year.
  const { countries: keyCountries, habits: keyHabits } = yearKey(snap, year);
  const legend = (keyCountries.length > 0 || keyHabits.length > 0) && (
    <div className="text-muted flex flex-wrap gap-x-3 gap-y-[5px] px-0.5 pb-3 text-[12.5px]">
      {keyCountries.map((c) => (
        <span key={c.code} className="flex items-center gap-[5px]">
          <i
            className="size-2 rounded-[3px]"
            style={{
              background: `color-mix(in srgb, ${c.color} 20%, white)`,
              boxShadow: `inset 0 0 0 1px ${c.color}`,
            }}
          />
          {countryShortName(c.code)}
        </span>
      ))}
      {keyCountries.length > 0 && keyHabits.length > 0 && (
        <span className="h-0 w-full" />
      )}
      {keyHabits.map((h) => (
        <span key={h.id} className="flex items-center gap-[5px]">
          <Dot color={h.color} ring={h.kind === "avoid"} size={8} />
          {h.name}
        </span>
      ))}
    </div>
  );
  const hint = snap.ready && snap.days.size === 0 && (
    <p className="text-muted px-1 pb-3 text-[13px]">
      Tap a day to log where you were and what you did. Drag across days to log
      several at once.
    </p>
  );

  // Year view opens on the month you were looking at (the current one at
  // first), before the first paint so the page never visibly jumps.
  // Only when entering Year view; stepping years keeps the scroll position.
  // The phone and desktop layouts are separate trees, so crossing the
  // breakpoint places the new one too.
  const placedFor = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    if (view !== "year") {
      placedFor.current = null;
      return;
    }
    if (placedFor.current === desktop) return;
    placedFor.current = desktop;
    document
      .querySelector(`[data-month="${month}"]`)
      ?.scrollIntoView({ block: "start" });
  }, [view, month, desktop]);

  // When the sheet opens over the picked day, nudge it up just enough to stay
  // visible, once per opening. Later taps change the pick without moving the
  // page, and a drag finishes before anything moves (moving the grid under
  // the finger would change the range).
  const hasPick = !desktop && picking.selection.length > 0;
  const first = picking.selection[0];
  const scrolledForOpen = useRef(false);
  useEffect(() => {
    if (!hasPick) {
      scrolledForOpen.current = false;
      return;
    }
    if (picking.dragging || scrolledForOpen.current || !first) return;
    scrolledForOpen.current = true;
    const cell = document.querySelector(`[data-date="${first}"]`);
    const scroller = cell?.closest(".overflow-y-auto");
    if (cell && scroller) {
      const sheetTop =
        window.innerHeight - Math.min(560, window.innerHeight * 0.62);
      const overlap = cell.getBoundingClientRect().bottom - (sheetTop - 16);
      if (overlap > 0) scroller.scrollBy({ top: overlap, behavior: "smooth" });
    }
  }, [hasPick, picking.dragging, first]);

  if (desktop) {
    const title = selectionTitle(picking.selection);
    const single =
      picking.selection.length === 1 ? picking.selection[0] : undefined;
    return (
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_340px]">
        <main className="flex min-h-0 flex-col px-[26px] py-[22px]">
          <div className="mb-3.5 flex h-12 flex-none items-center justify-between gap-4">
            {view === "month" ? (
              <div className="display text-[40px] leading-none font-[750] tracking-[-0.03em] whitespace-nowrap">
                {MONTHS[month - 1]}{" "}
                <span className="text-faint font-medium">{year}</span>
              </div>
            ) : (
              <YearButton
                year={year}
                open={yearPicker}
                onClick={() => setYearPicker(true)}
                size="desktop"
              />
            )}
            <div className="flex items-center gap-2">
              <div className="w-[180px]">{viewSeg}</div>
              <button
                type="button"
                onClick={() => go({ year: now.year, month: now.month })}
                className="border-line bg-surface rounded-full border px-3 py-[5px] text-[13.5px]"
              >
                Today
              </button>
              {chevrons}
            </div>
          </div>
          {view === "month" ? (
            <DesktopMonth
              year={year}
              month={month}
              today={today}
              look={look}
              picking={picking}
            />
          ) : (
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
              {legend}
              {hint}
              <YearCalendar
                year={year}
                today={today}
                mode={{ kind: "all", look }}
                picking={picking}
                columns={4}
              />
            </div>
          )}
        </main>
        <aside className="border-line bg-surface flex min-h-0 flex-col gap-1.5 border-l px-[22px] py-[22px]">
          <div className="text-muted text-sm">
            {picking.selection.length > 1 ? "Picked days" : "Picked day"}
          </div>
          {picking.selection.length === 0 ? (
            <p className="text-muted text-sm">
              Click a day, or drag across days, to log them.
            </p>
          ) : (
            <>
              {/* Same height for one day or a range, so the list below stays put. */}
              <div className="h-[78px]">
                <div className="display line-clamp-2 text-[26px] leading-[1.1] font-bold">
                  {single ? (
                    <>
                      {formatLong(single).split(" ")[0]}
                      <br />
                      {formatLong(single).split(" ").slice(1).join(" ")}
                    </>
                  ) : (
                    title.title
                  )}
                </div>
                <div className="text-muted text-sm">
                  {single ? dateParts(single).year : title.sub}
                </div>
              </div>
              <LogChecklist
                selection={picking.selection}
                today={today}
                onSaved={() => undefined}
              />
            </>
          )}
        </aside>
        <YearPicker
          open={yearPicker}
          onClose={() => setYearPicker(false)}
          year={year}
          currentYear={now.year}
          onPick={(y) => go({ year: y })}
        />
      </div>
    );
  }

  return (
    <>
      <Screen className={cx(picking.selection.length > 0 && "pb-[62dvh]")}>
        <div className="bg-app sticky top-0 z-10 -mx-4 -mt-3 mb-1 flex h-14 items-center justify-between gap-2 px-4 pt-2">
          {view === "year" ? (
            <YearButton
              year={year}
              open={yearPicker}
              onClick={() => setYearPicker(true)}
            />
          ) : (
            <div className="display text-[26px] font-bold whitespace-nowrap">
              {MONTHS_SHORT[month - 1]}{" "}
              <span className="text-faint font-medium">{year}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            {viewSeg}
            {chevrons}
          </div>
        </div>
        {hint}
        {view === "year" ? (
          <>
            {legend}
            <YearCalendar
              year={year}
              today={today}
              mode={{ kind: "all", look }}
              picking={picking}
            />
          </>
        ) : (
          <MonthGrid
            year={year}
            month={month}
            today={today}
            look={look}
            picking={picking}
          />
        )}
      </Screen>
      <YearPicker
        open={yearPicker}
        onClose={() => setYearPicker(false)}
        year={year}
        currentYear={now.year}
        onPick={(y) => go({ year: y })}
      />
      <LogSheet
        selection={picking.selection}
        today={today}
        onClose={picking.clear}
        dragging={picking.dragging}
      />
    </>
  );
}
