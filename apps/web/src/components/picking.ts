import { useCallback, useEffect, useRef, useState } from "react";

import type { ISODate } from "@dotyear/core";
import { dateRange } from "@dotyear/core";

/**
 * Picking days on a calendar: tap a day, or press and drag across several.
 * With `toggle`, tapping while days are picked adds or removes that day.
 */
export function useDayPicking(
  today: ISODate,
  toggle: boolean,
  initial: ISODate[] = [],
) {
  const [selection, setSelection] = useState<ISODate[]>(initial);
  const drag = useRef<{ anchor: ISODate; last: ISODate } | null>(null);

  useEffect(() => {
    const end = () => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      if (d.anchor === d.last) {
        setSelection((sel) =>
          toggle && sel.length
            ? sel.includes(d.anchor)
              ? sel.filter((x) => x !== d.anchor)
              : [...sel, d.anchor].sort()
            : [d.anchor],
        );
      }
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [toggle]);

  const range = (a: ISODate, b: ISODate) => {
    const [from, to] = a < b ? [a, b] : [b, a];
    return dateRange(from, to < today ? to : today);
  };

  const cellProps = useCallback(
    (date: ISODate) => {
      if (date > today) return {};
      return {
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
          setSelection(range(d.anchor, date));
        },
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [today],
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
