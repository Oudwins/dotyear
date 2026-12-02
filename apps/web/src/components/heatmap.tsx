import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";

import type { ISODate } from "@dotyear/core";
import { heatmapLayout } from "@dotyear/core";

import { cx } from "./primitives";

/** A cell's look: a CSS background, or null for an empty day. */
export type CellPaint = string | null;

export function splitPaint(colors: string[]): CellPaint {
  if (colors.length === 0) return null;
  if (colors.length === 1) return colors[0] ?? null;
  return `linear-gradient(135deg, ${colors[0]} 0 50%, ${colors[1]} 50%)`;
}

/**
 * Days as squares, one column per week starting Monday, like a contribution
 * graph. Click a square to log that day; hover shows what happened.
 */
export function Heatmap({
  from,
  to,
  today,
  paint,
  onPick,
  tooltip,
  large,
}: {
  from: ISODate;
  to: ISODate;
  today: ISODate;
  paint: (date: ISODate) => CellPaint;
  onPick?: (date: ISODate) => void;
  tooltip?: (date: ISODate) => ReactNode;
  large?: boolean;
}) {
  const layout = useMemo(
    () => heatmapLayout(from, to, large),
    [from, to, large],
  );
  const [hover, setHover] = useState<{ date: ISODate; rect: DOMRect } | null>(
    null,
  );
  const gap = large ? 2.5 : 1.5;
  const cols = `repeat(${layout.columns}, minmax(0, 1fr))`;

  return (
    <div onMouseLeave={() => setHover(null)}>
      <div
        className={cx(
          "text-muted mb-[3px] grid h-3.5",
          large ? "text-[11.5px]" : "text-[10.5px]",
        )}
        style={{ gridTemplateColumns: cols, columnGap: gap }}
        aria-hidden
      >
        {layout.months.map((m) => (
          <span
            key={`${m.label}-${m.column}`}
            className="w-0 whitespace-nowrap"
            style={{ gridColumn: m.column + 1 }}
          >
            {m.label}
          </span>
        ))}
      </div>
      <div
        className="grid"
        style={{
          gridTemplateColumns: cols,
          gridTemplateRows: "repeat(7, auto)",
          gridAutoFlow: "column",
          gap,
        }}
      >
        {Array.from({ length: layout.lead }, (_, i) => (
          <i key={`lead-${i}`} />
        ))}
        {layout.days.map((date) => {
          const future = date > today;
          const bg = future ? null : paint(date);
          const isToday = date === today;
          const radius = large ? 2.5 : 1.5;
          return (
            <i
              key={date}
              role={onPick && !future ? "button" : undefined}
              aria-label={onPick && !future ? date : undefined}
              onClick={onPick && !future ? () => onPick(date) : undefined}
              onMouseEnter={
                tooltip
                  ? (e) =>
                      setHover({
                        date,
                        rect: e.currentTarget.getBoundingClientRect(),
                      })
                  : undefined
              }
              className={cx(
                "relative block aspect-square",
                onPick && !future && "cursor-pointer",
              )}
              style={{
                borderRadius: radius,
                background: future ? "transparent" : (bg ?? "var(--empty)"),
                boxShadow: isToday
                  ? "0 0 0 1.5px var(--app), 0 0 0 3px var(--ink)"
                  : hover?.date === date
                    ? "0 0 0 1.5px #fff, 0 0 0 3px var(--accent)"
                    : future
                      ? "inset 0 0 0 1px var(--empty)"
                      : undefined,
                zIndex: isToday || hover?.date === date ? 1 : undefined,
              }}
            />
          );
        })}
      </div>
      {hover &&
        tooltip &&
        createPortal(
          <Tip rect={hover.rect}>{tooltip(hover.date)}</Tip>,
          document.body,
        )}
    </div>
  );
}

function Tip({ rect, children }: { rect: DOMRect; children: ReactNode }) {
  const left = rect.left - 222 < 8 ? rect.right + 12 : rect.left - 222;
  return (
    <div
      className="bg-ink pointer-events-none fixed z-50 w-[210px] rounded-xl px-3 py-2.5 text-[12.5px] text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,.4)]"
      style={{
        left,
        top: rect.top + rect.height / 2,
        transform: "translateY(-50%)",
      }}
    >
      {children}
    </div>
  );
}
