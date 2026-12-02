import { useEffect, useMemo, useRef, useState } from "react";

import type { ISODate } from "@dotyear/core";
import { dateRange, formatLong } from "@dotyear/core";

/** The day a pointer or key event is on: the nearest element with data-date. */
function dayOf(target: EventTarget | null) {
  if (!(target instanceof Element)) return undefined;
  return target.closest<HTMLElement>("[data-date]")?.dataset.date;
}

/** Attributes that make a day pickable; the grid's listeners do the rest. */
export function dayAttrs(date: ISODate, today: ISODate) {
  if (date > today) return {};
  return {
    "data-date": date,
    role: "button",
    tabIndex: 0,
    "aria-label": formatLong(date),
  };
}

/**
 * Picking days on a calendar: tap a day, or press and drag across several.
 * With `toggle`, tapping while days are picked adds or removes that day.
 * Days are focusable, and Enter or Space picks them like a tap.
 *
 * Listeners sit on the grid (`gridProps`), not on each day, and `pickedIn`
 * gives each month a key that only changes when its own days do, so a drag
 * re-renders just the months it touches.
 */
export function useDayPicking(
  today: ISODate,
  toggle: boolean,
  initial: ISODate[] = [],
) {
  const [selection, setSelection] = useState<ISODate[]>(initial);
  const picked = useMemo(() => new Set(selection), [selection]);
  const drag = useRef<{ anchor: ISODate; last: ISODate } | null>(null);
  // True while a press or drag is in progress, so callers can hold off
  // moving the page until it ends.
  const [dragging, setDragging] = useState(false);

  const tap = (date: ISODate) =>
    setSelection((sel) =>
      toggle && sel.length
        ? sel.includes(date)
          ? sel.filter((x) => x !== date)
          : [...sel, date].sort()
        : [date],
    );

  useEffect(() => {
    const end = () => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      setDragging(false);
      if (d.anchor === d.last)
        setSelection((sel) =>
          toggle && sel.length
            ? sel.includes(d.anchor)
              ? sel.filter((x) => x !== d.anchor)
              : [...sel, d.anchor].sort()
            : [d.anchor],
        );
    };
    // The browser took over the gesture (e.g. to scroll): not a tap.
    const cancel = () => {
      drag.current = null;
      setDragging(false);
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [toggle]);

  const gridProps = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      const date = dayOf(e.target);
      if (e.button !== 0 || !date || date > today) return;
      // Touch captures the pointer to the first day; release it so the
      // others see it move.
      if (
        e.target instanceof Element &&
        e.target.hasPointerCapture(e.pointerId)
      )
        e.target.releasePointerCapture(e.pointerId);
      drag.current = { anchor: date, last: date };
      setDragging(true);
    },
    onPointerOver: (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current;
      const date = dayOf(e.target);
      if (!d || !date || date > today || d.last === date) return;
      d.last = date;
      const [from, to] = d.anchor < date ? [d.anchor, date] : [date, d.anchor];
      setSelection(dateRange(from, to < today ? to : today));
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      const date = dayOf(e.target);
      if (!date || date > today || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      tap(date);
    },
  };

  return {
    selection,
    dragging,
    setSelection,
    clear: () => setSelection([]),
    isPicked: (date: ISODate) => picked.has(date),
    /** The picked days in one month, as a key for memoized months. */
    pickedIn: (year: number, month: number) => {
      const prefix = `${year}-${String(month).padStart(2, "0")}`;
      return selection.filter((d) => d.startsWith(prefix)).join(",");
    },
    gridProps,
  };
}

export type DayPicking = ReturnType<typeof useDayPicking>;
