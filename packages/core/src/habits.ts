import type { ISODate } from "./dates";
import type { Day, Habit } from "./model";
import {
  dateParts,
  formatWithWeekday,
  fromDayNum,
  plural,
  toDayNum,
} from "./dates";

/** Dates a habit was logged, oldest first, up to today. */
export function habitDates(
  habitId: string,
  days: Iterable<Day>,
  today: ISODate,
) {
  const out: ISODate[] = [];
  for (const d of days)
    if (d.date <= today && d.habits.includes(habitId)) out.push(d.date);
  return out.sort();
}

/** Every label comes from the habit's kind; the app never assumes what a habit is. */
export function habitLabels(habit: Pick<Habit, "kind">) {
  return habit.kind === "do"
    ? {
        unitOne: "day since",
        unitMany: "days since",
        mark: "Mark today",
        marked: "Done today",
        lastPrefix: "Last done",
      }
    : {
        unitOne: "day without",
        unitMany: "days without",
        mark: "Log today",
        marked: "Logged today",
        lastPrefix: "Last logged",
      };
}

export function habitKindCopy(kind: Habit["kind"]) {
  return kind === "do"
    ? { title: "Something I do", help: "Counts days since you last did it." }
    : {
        title: "Something I'm cutting out",
        help: "Counts days without it. Log the days it happens.",
      };
}

export interface HabitStats {
  /** Days since (do) or days without (avoid). Null when a "do" habit was never done. */
  count: number | null;
  unit: string;
  lastLine: string;
  last: ISODate | null;
  doneToday: boolean;
  /** A "do" habit past its reminder. */
  due: boolean;
  timesInYear: number;
  usualGap: number | null;
  longestGap: number | null;
  /** Avoid: days without it in a row, now and at best. */
  currentStreak: number;
  longestStreak: number;
}

export function habitStats(
  habit: Habit,
  dates: ISODate[],
  today: ISODate,
  year = dateParts(today).year,
): HabitStats {
  const labels = habitLabels(habit);
  const T = toDayNum(today);
  const nums = dates.map(toDayNum);
  const lastNum = nums[nums.length - 1];
  const last = lastNum === undefined ? null : fromDayNum(lastNum);
  const created = Math.min(toDayNum(habit.createdAt), nums[0] ?? Infinity);

  let count: number | null;
  if (lastNum !== undefined) count = T - lastNum;
  // Never logged: "days without" runs from the day the habit was added.
  else count = habit.kind === "avoid" ? Math.max(0, T - created + 1) : null;

  const gaps = nums.slice(1).map((n, i) => n - (nums[i] ?? n));
  const usualGap = gaps.length
    ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)
    : null;
  const longestGap = gaps.length ? Math.max(...gaps) : null;

  // Streaks without it: the gaps between logged days, plus before the first and up to today.
  const bounds = [created - 1, ...nums, T + 1];
  const streaks = bounds.slice(1).map((n, i) => n - (bounds[i] ?? n) - 1);
  const currentStreak = habit.kind === "avoid" ? (count ?? 0) : 0;
  const longestStreak = habit.kind === "avoid" ? Math.max(0, ...streaks) : 0;

  const lastLine = last
    ? `${labels.lastPrefix} ${formatWithWeekday(last)}`
    : habit.kind === "do"
      ? "Not done yet"
      : "Nothing logged yet";

  return {
    count,
    unit: count === 1 ? labels.unitOne : labels.unitMany,
    lastLine,
    last,
    doneToday: lastNum === T,
    due:
      habit.kind === "do" &&
      habit.remindAfter !== null &&
      (count ?? T - created) >= habit.remindAfter,
    timesInYear: dates.filter((d) => dateParts(d).year === year).length,
    usualGap,
    longestGap,
    currentStreak,
    longestStreak,
  };
}

/** Three figures for the habit page. */
export function habitFigures(habit: Habit, stats: HabitStats, year: number) {
  const gap = (n: number | null) => (n === null ? "–" : plural(n, "day"));
  if (habit.kind === "do")
    return [
      { value: String(stats.timesInYear), label: `times in ${year}` },
      { value: gap(stats.usualGap), label: "usual gap" },
      { value: gap(stats.longestGap), label: "longest gap" },
    ];
  return [
    { value: String(stats.timesInYear), label: `times logged in ${year}` },
    { value: gap(stats.currentStreak), label: "current streak" },
    { value: gap(stats.longestStreak), label: "longest streak" },
  ];
}

export type HabitCell = "on" | "slip" | "empty" | "planned" | "future";

/**
 * How a day looks on a habit's heatmap. "do": logged days are on. "avoid":
 * logged days are slips, and the run since the last one is the current streak.
 */
export function habitCell(
  habit: Habit,
  logged: Set<ISODate>,
  last: ISODate | null,
  date: ISODate,
  today: ISODate,
  planned?: Set<ISODate>,
): HabitCell {
  if (date > today) return planned?.has(date) ? "planned" : "future";
  if (habit.kind === "do") return logged.has(date) ? "on" : "empty";
  if (logged.has(date)) return "slip";
  const since = last ?? habit.createdAt;
  return date > since || (!last && date === since) ? "on" : "empty";
}

/** Short figure for lists: "12 days", "23 without". */
export function habitShortCount(habit: Habit, stats: HabitStats) {
  if (stats.count === null) return "–";
  return habit.kind === "do"
    ? plural(stats.count, "day")
    : `${stats.count} without`;
}
