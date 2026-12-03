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

  // One path per color rather than a node per day: a year is ~370 squares,
  // and a handful of paths mounts and redraws far faster.
  const shapes = useMemo(() => {
    if (!cell) return null;
    const fills = new Map<string, string[]>();
    // Days ahead of today with something on them: drawn faded.
    const planned = new Map<string, string[]>();
    const add = (color: string, d: string, into = fills) => {
      const list = into.get(color);
      if (list) list.push(d);
      else into.set(color, [d]);
    };
    const r = Math.min(1.5, cell / 4);
    let ring: { x: number; y: number } | null = null;
    const box = (x: number, y: number, s: number) =>
      `M${x + r} ${y}h${s - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${s - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - s}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - s}a${r} ${r} 0 0 1 ${r} ${-r}z`;
    const future: string[] = [];
    for (const [i, date] of layout.days.entries()) {
      const k = i + layout.lead;
      const x = pad + Math.floor(k / 7) * step;
      const y = pad + (k % 7) * step;
      const p = paint(date);
      const ahead = date > today;
      if (ahead && !p) {
        future.push(box(x + 0.5, y + 0.5, cell - 1));
        continue;
      }
      if (date === today) ring = { x, y };
      const into = ahead ? planned : fills;
      if (Array.isArray(p)) {
        add(p[0], `M${x} ${y}h${cell}L${x} ${y + cell}z`, into);
        add(p[1], `M${x + cell} ${y}v${cell}h${-cell}z`, into);
      } else add(p ?? c.empty, box(x, y, cell), into);
    }
    return {
      fills: [...fills],
      planned: [...planned],
      future: future.join(""),
      ring,
    };
  }, [layout, cell, step, today, paint]);

  const pick = (x: number, y: number) => {
    if (!onPick || !cell) return;
    const k =
      Math.floor((x - pad) / step) * 7 +
      Math.min(6, Math.max(0, Math.floor((y - pad) / step)));
    const date = layout.days[k - layout.lead];
    if (date) onPick(date);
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
          {shapes?.fills.map(([color, d]) => (
            <Path key={color} d={d.join("")} fill={color} />
          ))}
          {shapes?.planned.map(([color, d]) => (
            <Path key={color} d={d.join("")} fill={color} opacity={0.55} />
          ))}
          {shapes?.future ? (
            <Path
              d={shapes.future}
              fill="none"
              stroke={c.empty}
              strokeWidth={1}
            />
          ) : null}
          {shapes?.ring ? (
            <Rect
              x={shapes.ring.x - 1.2}
              y={shapes.ring.y - 1.2}
              width={cell + 2.4}
              height={cell + 2.4}
              rx={2.5}
              fill="none"
              stroke={c.ink}
              strokeWidth={1.4}
            />
          ) : null}
        </Svg>
      </Pressable>
    </View>
  );
});
