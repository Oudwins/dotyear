import { useMemo, useRef, useState } from "react";
import { Gesture } from "react-native-gesture-handler";

import type { ISODate } from "@dotyear/core";
import { dateRange } from "@dotyear/core";

/**
 * Picked days on a calendar. Tap picks one day; with `toggle`, tapping while
 * days are picked adds or removes that day. Dragging picks a range. Future
 * days can be picked too, to plan ahead.
 */
export function useDayPicking(toggle: boolean) {
  const [selection, setSelection] = useState<ISODate[]>([]);
  const [dragging, setDragging] = useState(false);
  const picked = useMemo(() => new Set(selection), [selection]);
  return {
    selection,
    picked,
    /** A drag is under way; wait for it to end before moving the page. */
    dragging,
    setDragging,
    clear: () => setSelection([]),
    tap: (date: ISODate) =>
      setSelection((sel) =>
        toggle && sel.length
          ? sel.includes(date)
            ? sel.filter((d) => d !== date)
            : [...sel, date].sort()
          : [date],
      ),
    dragTo: (anchor: ISODate, date: ISODate) => {
      const [a, b] = anchor < date ? [anchor, date] : [date, anchor];
      setSelection(dateRange(a, b));
    },
  };
}

export type DayPicking = ReturnType<typeof useDayPicking>;

/**
 * Tap and drag on a grid of days. `hit` turns a point into a day. With
 * `longPress`, dragging starts after holding, so the page can still scroll.
 */
export function useGridGesture(
  hit: (x: number, y: number) => ISODate | null,
  picking: DayPicking | undefined,
  longPress: boolean,
) {
  const begin = useRef({ x: 0, y: 0 });
  const anchor = useRef<ISODate | null>(null);
  const hitRef = useRef(hit);
  hitRef.current = hit;
  const pickRef = useRef(picking);
  pickRef.current = picking;

  return useMemo(() => {
    const pan = Gesture.Pan()
      .runOnJS(true)
      .onBegin((e) => {
        begin.current = { x: e.x, y: e.y };
      })
      .onStart(() => {
        const d = hitRef.current(begin.current.x, begin.current.y);
        anchor.current = d;
        pickRef.current?.setDragging(true);
        if (d) pickRef.current?.dragTo(d, d);
      })
      .onUpdate((e) => {
        const d = hitRef.current(e.x, e.y);
        if (d && anchor.current) pickRef.current?.dragTo(anchor.current, d);
      })
      // Runs after end, cancel and failure alike, so the flag can't stick.
      .onFinalize(() => {
        pickRef.current?.setDragging(false);
        anchor.current = null;
      });
    if (longPress) pan.activateAfterLongPress(280);
    else pan.minDistance(6);
    const tap = Gesture.Tap()
      .runOnJS(true)
      .onEnd((e, ok) => {
        if (!ok) return;
        const d = hitRef.current(e.x, e.y);
        if (d) pickRef.current?.tap(d);
      });
    return Gesture.Exclusive(pan, tap);
  }, [longPress]);
}
