import type { ReactNode } from "react";
import { memo, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import type { ISODate } from "@dotyear/core";
import { formatLong, heatmapLayout } from "@dotyear/core";

import { cx } from "./primitives";

/** A cell's look: a CSS background, or null for an empty day. */
export type CellPaint = string | null;

export function splitPaint(colors: string[]): CellPaint {
  if (colors.length === 0) return null;
  if (colors.length === 1) return colors[0] ?? null;
  return `linear-gradient(135deg, ${colors[0]} 0 50%, ${colors[1]} 50%)`;
}

/** Values going into the markup can't break out of their attribute. */
const escape = (s: string) =>
  s.replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);

const dateOf = (target: EventTarget | null) =>
  target instanceof HTMLElement ? target.dataset.d : undefined;

/**
 * Days as squares, one column per week starting Monday, like a contribution
 * graph. Click a square to log that day; hover shows what happened.
 *
 * The squares are plain markup built once per change, with one listener on
 * the grid, so a year of them costs almost nothing to render or update.
 */
export const Heatmap = memo(function Heatmap({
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

  const html = useMemo(() => {
    let out = "<i></i>".repeat(layout.lead);
    for (const date of layout.days) {
      if (date > today) {
        out += `<i class="hm-f"></i>`;
        continue;
      }
      const bg = escape(paint(date) ?? "var(--empty)");
      const cls = date === today ? "hm-d hm-t" : "hm-d";
      // Pickable days are labelled buttons for screen readers.
      const a11y = onPick
        ? ` role="button" aria-label="${formatLong(date)}"`
        : "";
      out += `<i class="${cls}" data-d="${date}"${a11y} style="background:${bg}"></i>`;
    }
    return out;
  }, [layout, today, paint, onPick]);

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
        role={onPick ? "group" : "img"}
        aria-label={`Days from ${from} to ${to}`}
        className={cx("hm grid", large && "hm-lg", onPick && "hm-pick")}
        style={{
          gridTemplateColumns: cols,
          gridTemplateRows: "repeat(7, auto)",
          gridAutoFlow: "column",
          gap,
        }}
        onClick={
          onPick
            ? (e) => {
                const date = dateOf(e.target);
                if (date) onPick(date);
              }
            : undefined
        }
        onMouseOver={
          tooltip
            ? (e) => {
                const date = dateOf(e.target);
                if (
                  date &&
                  date !== hover?.date &&
                  e.target instanceof HTMLElement
                )
                  setHover({ date, rect: e.target.getBoundingClientRect() });
              }
            : undefined
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {hover &&
        tooltip &&
        createPortal(
          <Tip rect={hover.rect}>{tooltip(hover.date)}</Tip>,
          document.body,
        )}
    </div>
  );
});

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
