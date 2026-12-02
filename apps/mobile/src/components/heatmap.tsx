import { memo, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import type { ISODate } from "@dotyear/core";
import { heatmapLayout } from "@dotyear/core";

import { c } from "~/lib/theme";
import { T } from "./ui";

/** A cell's color; two colors split it diagonally; null is an empty day. */
export type CellPaint = string | [string, string] | null;

export function splitPaint(colors: string[]): CellPaint {
  const [a, b] = colors;
  if (a && b) return [a, b];
  return a ?? null;
}

/**
 * Days as squares, one column per week starting Monday. One SVG per heatmap;
 * a tap finds the day under the finger.
 */
export const Heatmap = memo(function Heatmap({
  from,
  to,
  today,
  paint,
  onPick,
}: {
  from: ISODate;
  to: ISODate;
  today: ISODate;
  paint: (date: ISODate) => CellPaint;
  onPick?: (date: ISODate) => void;
}) {
  const layout = useMemo(() => heatmapLayout(from, to), [from, to]);
  const [w, setW] = useState(0);
  const gap = w > 0 && w < 300 ? 1 : 1.5;
  // Room around the grid for today's ring.
  const pad = 2;
  const cell =
    w > 0 ? (w - 2 * pad - gap * (layout.columns - 1)) / layout.columns : 0;
  const step = cell + gap;
  const h = 7 * cell + 6 * gap + 2 * pad;

  const cells = useMemo(() => {
    if (!cell) return null;
    return layout.days.map((date, i) => {
      const k = i + layout.lead;
      const x = pad + Math.floor(k / 7) * step;
      const y = pad + (k % 7) * step;
      const r = 1.5;
      if (date > today)
        return (
          <Rect
            key={date}
            x={x + 0.5}
            y={y + 0.5}
            width={cell - 1}
            height={cell - 1}
            rx={r}
            fill="none"
            stroke={c.empty}
            strokeWidth={1}
          />
        );
      const p = paint(date);
      const ring =
        date === today ? (
          <Rect
            key={`${date}-t`}
            x={x - 1.2}
            y={y - 1.2}
            width={cell + 2.4}
            height={cell + 2.4}
            rx={2.5}
            fill="none"
            stroke={c.ink}
            strokeWidth={1.4}
          />
        ) : null;
      if (Array.isArray(p))
        return [
          <Path
            key={`${date}-a`}
            d={`M${x} ${y}h${cell}L${x} ${y + cell}z`}
            fill={p[0]}
          />,
          <Path
            key={`${date}-b`}
            d={`M${x + cell} ${y}v${cell}h${-cell}z`}
            fill={p[1]}
          />,
          ring,
        ];
      return [
        <Rect
          key={date}
          x={x}
          y={y}
          width={cell}
          height={cell}
          rx={r}
          fill={p ?? c.empty}
        />,
        ring,
      ];
    });
  }, [layout, cell, step, today, paint]);

  const pick = (x: number, y: number) => {
    if (!onPick || !cell) return;
    const k =
      Math.floor((x - pad) / step) * 7 +
      Math.min(6, Math.max(0, Math.floor((y - pad) / step)));
    const date = layout.days[k - layout.lead];
    if (date && date <= today) onPick(date);
  };

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ height: 14, marginBottom: 3 }}>
        {cell > 0 &&
          layout.months.map((m) => (
            <T
              key={`${m.label}-${m.column}`}
              size={10.5}
              color={c.muted}
              style={{ position: "absolute", left: pad + m.column * step }}
            >
              {m.label}
            </T>
          ))}
      </View>
      <Pressable
        disabled={!onPick}
        onPress={(e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessibilityLabel="Year of days, tap one to log it"
      >
        <Svg width={w} height={h || 1}>
          {cells}
        </Svg>
      </Pressable>
    </View>
  );
});
