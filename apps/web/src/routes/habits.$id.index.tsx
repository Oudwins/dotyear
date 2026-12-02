import { useCallback, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import type { ISODate } from "@dotyear/core";
import {
  applyLog,
  dateParts,
  dayLook,
  deepen,
  habitFigures,
  habitLabels,
  habitView,
} from "@dotyear/core";

import { DetailCalendar } from "~/components/detail";
import { Dot, Empty } from "~/components/primitives";
import { NavRow, Screen } from "~/components/shell";
import { useSnapshot, useToday } from "~/lib/hooks";
import { getStore } from "~/lib/store";

export const Route = createFileRoute("/habits/$id/")({ component: HabitPage });

function HabitPage() {
  const { id } = Route.useParams();
  const snap = useSnapshot();
  const today = useToday();
  const habit = snap.habitsById.get(id);
  const view = useMemo(
    () => (habit ? habitView(habit, snap.days.values(), today) : null),
    [habit, snap.days, today],
  );
  const look = useCallback(
    (date: ISODate) =>
      dayLook(snap.days.get(date), snap.countriesByCode, snap.habitsById),
    [snap],
  );

  if (!snap.ready) return <Screen>{null}</Screen>;
  if (!habit || !view)
    return (
      <Screen narrow>
        <NavRow back="Home" />
        <Empty
          title="This habit isn't here"
          action={
            <Link to="/" className="text-accent">
              Go to Home
            </Link>
          }
        >
          It may have been removed on another device.
        </Empty>
      </Screen>
    );

  const labels = habitLabels(habit);
  const { stats } = view;
  const year = dateParts(today).year;
  const toggleToday = () =>
    void getStore().saveDays(
      applyLog(snap.days, [today], {
        places: {},
        habits: { [habit.id]: !stats.doneToday },
      }),
    );

  return (
    <Screen narrow>
      <NavRow
        back="Home"
        action={
          <Link
            to="/habits/$id/edit"
            params={{ id }}
            className="text-accent text-base"
          >
            Edit
          </Link>
        }
      />
      <h1 className="display flex items-center gap-2.5 text-[32px] leading-[1.1] font-bold">
        <Dot color={habit.color} ring={habit.kind === "avoid"} size={14} />
        {habit.name}
      </h1>
      <div className="mt-2 mb-0.5 flex items-end justify-between gap-2.5">
        <div className="flex items-end gap-2.5">
          <b
            className="display tabular text-[76px] leading-[0.85] font-[750] tracking-[-0.04em]"
            style={{ color: deepen(habit.color) }}
          >
            {stats.count ?? "–"}
          </b>
          <span className="pb-1.5 text-lg leading-[1.15] font-bold">
            {stats.count === null ? "not yet" : stats.unit}
            <small className="text-muted mt-[3px] block text-[13px] font-normal">
              {stats.lastLine}
            </small>
          </span>
        </div>
        <button
          type="button"
          onClick={toggleToday}
          aria-pressed={stats.doneToday}
          className={
            stats.doneToday
              ? "border-line bg-surface mb-1.5 rounded-[14px] border px-4 py-[11px] text-[15px] font-bold"
              : "bg-accent mb-1.5 rounded-[14px] px-4 py-[11px] text-[15px] font-bold text-white"
          }
        >
          {stats.doneToday ? `${labels.marked} ✓` : labels.mark}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {habitFigures(habit, stats, year).map((f) => (
          <div key={f.label} className="bg-surface rounded-[14px] px-3 py-2.5">
            <b className="display block text-[22px] leading-[1.1]">{f.value}</b>
            <span className="text-muted block text-xs leading-[1.25]">
              {f.label}
            </span>
          </div>
        ))}
      </div>
      <DetailCalendar
        today={today}
        look={look}
        mode={{
          kind: "hits",
          color: habit.color,
          has: (d) => view.logged.has(d),
        }}
        single={{
          kind: "hits",
          color: habit.color,
          has: (d) => view.logged.has(d),
        }}
      />
    </Screen>
  );
}
