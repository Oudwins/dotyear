import { useLayoutEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";

import { yearStrips } from "@dotyear/core";

import { useSnapshot } from "~/lib/hooks";
import { CheckIcon, ChevronDown, GlobeIcon } from "./icons";
import { Chevron, cx } from "./primitives";
import { Sheet, SheetHead } from "./sheet";

/** The year as a button that opens the year picker. */
export function YearButton({
  year,
  open,
  onClick,
  size = "phone",
}: {
  year: number;
  open: boolean;
  onClick: () => void;
  size?: "phone" | "desktop" | "small";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={`${year}, pick a year`}
      className={cx(
        "display flex items-center gap-2.5 leading-none font-bold tracking-[-0.03em]",
        size === "desktop"
          ? "text-[40px]"
          : size === "small"
            ? "text-[22px]"
            : "text-[34px]",
      )}
    >
      {year}
      <ChevronDown
        className={cx(
          "text-muted mt-1 size-5 transition-transform",
          open && "rotate-180",
        )}
      />
    </button>
  );
}

/** A scrolling grid of years; each strip shows which months have entries. */
export function YearPicker({
  open,
  onClose,
  year,
  currentYear,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  year: number;
  currentYear: number;
  onPick: (y: number) => void;
}) {
  const snap = useSnapshot();
  const strips = yearStrips(snap.days.values(), currentYear);
  const scroller = useRef<HTMLDivElement>(null);
  // Show the latest years before the sheet paints, not after.
  useLayoutEffect(() => {
    if (open)
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} label="Pick a year">
      <SheetHead title="Pick a year" onClose={onClose} />
      <p className="text-muted mt-0.5 mb-3 text-sm">
        The strip under each year shows which months have anything logged.
      </p>
      <div
        ref={scroller}
        className="no-scrollbar -mx-0.5 max-h-[300px] overflow-y-auto px-0.5"
      >
        <div className="grid grid-cols-3 gap-2">
          {strips.map((s) => (
            <button
              key={s.year}
              type="button"
              onClick={() => {
                onPick(s.year);
                onClose();
              }}
              className={cx(
                "rounded-[14px] border-[1.5px] px-3 pt-[11px] pb-3 text-left",
                s.year === year
                  ? "border-accent bg-accent-wash"
                  : "bg-surface border-transparent",
              )}
            >
              <b
                className={cx(
                  "display mb-[7px] block text-[19px] tracking-normal",
                  s.year === year
                    ? "text-accent"
                    : s.any
                      ? "font-bold"
                      : "text-faint font-medium",
                )}
              >
                {s.year}
              </b>
              <span className="grid grid-cols-12 gap-0.5">
                {s.months.map((on, i) => (
                  <i
                    key={i}
                    className="h-1.5 rounded-sm"
                    style={{
                      background: on ? "var(--accent)" : "var(--empty)",
                      opacity: on ? 0.75 : 1,
                    }}
                  />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

/** Add a habit or a country. Logging happens on the days themselves. */
export function AddSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const go = (to: "/habits/new" | "/countries/new") => {
    onClose();
    void navigate({ to });
  };
  return (
    <Sheet open={open} onClose={onClose} label="Add">
      <SheetHead title="Add" onClose={onClose} />
      <button
        type="button"
        onClick={() => go("/habits/new")}
        className="bg-surface mt-2.5 flex items-center gap-3.5 rounded-2xl p-3.5 text-left"
      >
        <span className="grid size-10 flex-none place-items-center rounded-xl bg-[#E0443E] text-white">
          <CheckIcon className="size-[22px]" />
        </span>
        <span className="flex-1">
          <b className="block">A habit</b>
          <span className="text-muted text-[13px]">
            Something you do, or something you're cutting out
          </span>
        </span>
        <Chevron />
      </button>
      <button
        type="button"
        onClick={() => go("/countries/new")}
        className="bg-surface mt-2.5 flex items-center gap-3.5 rounded-2xl p-3.5 text-left"
      >
        <span className="bg-accent grid size-10 flex-none place-items-center rounded-xl text-white">
          <GlobeIcon className="size-[22px]" />
        </span>
        <span className="flex-1">
          <b className="block">A country</b>
          <span className="text-muted text-[13px]">
            Count your days there against one or more rules
          </span>
        </span>
        <Chevron />
      </button>
      <p className="text-muted px-1 pt-3 pb-1 text-[13px]">
        To log days, tap them on Home or in the Calendar.
      </p>
    </Sheet>
  );
}
