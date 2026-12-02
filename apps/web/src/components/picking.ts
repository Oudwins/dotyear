import { useCallback, useEffect, useRef, useState } from "react";

import type { ISODate } from "@dotyear/core";
import { dateRange, formatLong } from "@dotyear/core";

/**
 * Picking days on a calendar: tap a day, or press and drag across several.
 * With `toggle`, tapping while days are picked adds or removes that day.
 * Days are focusable, and Enter or Space picks them like a tap.
 */
export function useDayPicking(
  today: ISODate,
  toggle: boolean,
  initial: ISODate[] = [],
) {
  const [selection, setSelection] = useState<ISODate[]>(initial);
  const drag = useRef<{ anchor: ISODate; last: ISODate } | null>(null);

  const tap = useCallback(
    (date: ISODate) =>
      setSelection((sel) =>
        toggle && sel.length
          ? sel.includes(date)
            ? sel.filter((x) => x !== date)
            : [...sel, date].sort()
          : [date],
      ),
    [toggle],
  );

  useEffect(() => {
    const end = () => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      if (d.anchor === d.last) tap(d.anchor);
    };
    // The browser took over the gesture (e.g. to scroll): not a tap.
    const cancel = () => {
      drag.current = null;
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [tap]);

  const cellProps = useCallback(
    (date: ISODate) => {
      if (date > today) return {};
      return {
        role: "button",
        tabIndex: 0,
        "aria-label": formatLong(date),
        onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          tap(date);
        },
        onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
          if (e.button !== 0) return;
          // Touch captures the pointer to the first cell; release it so other cells see it.
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
          drag.current = { anchor: date, last: date };
        },
        onPointerEnter: () => {
          const d = drag.current;
          if (!d || d.last === date) return;
          d.last = date;
          const [from, to] =
            d.anchor < date ? [d.anchor, date] : [date, d.anchor];
          setSelection(dateRange(from, to < today ? to : today));
        },
      };
    },
    [today, tap],
  );

  return {
    selection,
    setSelection,
    clear: () => setSelection([]),
    isPicked: (date: ISODate) => selection.includes(date),
    cellProps,
  };
}

export type DayPicking = ReturnType<typeof useDayPicking>;
