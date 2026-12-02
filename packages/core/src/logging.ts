import type { CountryCode } from "./countries";
import type { ISODate } from "./dates";
import type { Country, Day } from "./model";
import {
  dateParts,
  formatRange,
  formatShort,
  toDayNum,
  weekday,
  WEEKDAYS,
} from "./dates";

/**
 * Logging works on a set of days: set each place and habit on or off, and
 * saving writes that to every picked day. A mixed item (on for some of the
 * picked days) stays as it is unless changed.
 */
export type Tri = "on" | "off" | "mixed";

export interface LogChanges {
  places: Record<CountryCode, boolean>;
  habits: Record<string, boolean>;
  /** Where you were at midnight on the picked days; null clears it. */
  midnight?: CountryCode | null;
}

export const emptyChanges = (): LogChanges => ({ places: {}, habits: {} });

/** How many picked days have each place and habit. */
export function selectionCounts(
  days: ReadonlyMap<ISODate, Day>,
  selection: ISODate[],
) {
  const places = new Map<CountryCode, number>();
  const habits = new Map<string, number>();
  for (const date of selection) {
    const d = days.get(date);
    if (!d) continue;
    for (const p of d.places) places.set(p, (places.get(p) ?? 0) + 1);
    for (const h of d.habits) habits.set(h, (habits.get(h) ?? 0) + 1);
  }
  return { places, habits };
}

export function triState(count: number, total: number): Tri {
  return count === 0 ? "off" : count >= total ? "on" : "mixed";
}

/** The state an item shows in the sheet, after any change the user made. */
export function itemState(
  count: number,
  total: number,
  change: boolean | undefined,
): Tri {
  if (change !== undefined) return change ? "on" : "off";
  return triState(count, total);
}

/** Tapping an item: mixed and off turn on, on turns off. */
export function nextState(current: Tri) {
  return current !== "on";
}

/** Places to offer in the sheet: ones on the picked days first, then the rest. */
export function sheetPlaces(
  countries: Country[],
  counts: Map<CountryCode, number>,
  changes: LogChanges,
) {
  const codes = [
    ...new Set([
      ...counts.keys(),
      ...Object.keys(changes.places),
      ...countries.map((c) => c.code),
    ]),
  ];
  const present = (c: CountryCode) =>
    (counts.get(c) ?? 0) > 0 || changes.places[c] === true;
  return codes.sort((a, b) => Number(present(b)) - Number(present(a)));
}

/** The updated days; a day left with nothing on it should be deleted. */
export function applyLog(
  days: ReadonlyMap<ISODate, Day>,
  selection: ISODate[],
  changes: LogChanges,
): Day[] {
  return selection.map((date) => {
    const old = days.get(date);
    const places = new Set(old?.places ?? []);
    const habits = new Set(old?.habits ?? []);
    for (const [code, on] of Object.entries(changes.places)) {
      if (on) places.add(code);
      else places.delete(code);
    }
    for (const [id, on] of Object.entries(changes.habits)) {
      if (on) habits.add(id);
      else habits.delete(id);
    }
    let midnight = old?.midnight;
    if (changes.midnight !== undefined)
      midnight = changes.midnight ?? undefined;
    if (midnight && (!places.has(midnight) || places.size < 2))
      midnight = undefined;
    const day: Day = { date, places: [...places], habits: [...habits] };
    if (midnight) day.midnight = midnight;
    return day;
  });
}

export const isEmptyDay = (d: Day) =>
  d.places.length === 0 && d.habits.length === 0;

/** Did anything change compared with what's stored? */
export function dayChanged(a: Day | undefined, b: Day) {
  const same = (x: string[] = [], y: string[] = []) =>
    x.length === y.length && x.every((v) => y.includes(v));
  if (!a) return !isEmptyDay(b);
  return (
    !same(a.places, b.places) ||
    !same(a.habits, b.habits) ||
    a.midnight !== b.midnight
  );
}

/** Title, subtitle and save label for the log sheet. */
export function selectionTitle(selection: ISODate[]) {
  const sorted = [...selection].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const n = sorted.length;
  if (!first || !last)
    return {
      title: "Pick days",
      sub: "Tap a day, or drag across several",
      save: "Save",
    };
  if (n === 1)
    return {
      title: formatShort(first),
      sub: `${WEEKDAYS[weekday(first)]} ${dateParts(first).year}`,
      save: "Save day",
    };
  const contiguous = toDayNum(last) - toDayNum(first) + 1 === n;
  return contiguous
    ? {
        title: formatRange(first, last),
        sub: `${n} days`,
        save: `Save ${n} days`,
      }
    : {
        title: `${n} days`,
        sub: `Picked between ${formatRange(first, last)}`,
        save: `Save ${n} days`,
      };
}

/** Whether to ask where you were at midnight: only when a rule counts that way. */
export function asksMidnight(countries: Country[]) {
  return countries.some((c) => c.rules.some((r) => r.dayCounts === "midnight"));
}

/**
 * Three-way merge of a day changed in two places (two devices, or this
 * device and a sync that arrived mid-save). A place or habit stays if both
 * sides have it, or if one side added it; removing it on either side wins
 * over leaving it alone. Without a common base, both sides are unioned.
 */
export function mergeDays(base: Day | undefined, a: Day, b: Day): Day {
  const merge = (x: string[], y: string[], o: string[] | undefined) =>
    [...new Set([...x, ...y])].filter(
      (v) => (x.includes(v) && y.includes(v)) || !o?.includes(v),
    );
  const places = merge(a.places, b.places, base?.places);
  const day: Day = {
    date: a.date,
    places,
    habits: merge(a.habits, b.habits, base?.habits),
  };
  const midnight =
    a.midnight !== base?.midnight ? a.midnight : (b.midnight ?? a.midnight);
  if (midnight && places.includes(midnight) && places.length > 1)
    day.midnight = midnight;
  return day;
}

/** "3 of 14 days" next to an item on some of the picked days. */
export function partialCount(
  n: number,
  total: number,
  change: boolean | undefined,
) {
  return total > 1 && n > 0 && n < total && change === undefined
    ? `${n} of ${total} days`
    : null;
}

/**
 * The midnight question in the log sheet: asked only when a rule counts at
 * midnight and the picked days end up in more than one place. Saving needs
 * an answer then.
 */
export function midnightQuestion(
  countries: Country[],
  days: ReadonlyMap<ISODate, Day>,
  selection: ISODate[],
  ticked: CountryCode[],
  changes: LogChanges,
) {
  const ask = asksMidnight(countries) && ticked.length > 1;
  const stored = selection.map((d) => days.get(d)?.midnight);
  const shared =
    stored[0] && stored.every((m) => m === stored[0]) ? stored[0] : undefined;
  const answer =
    changes.midnight ??
    (shared && ticked.includes(shared) ? shared : undefined);
  return {
    ask,
    answer,
    missing: ask && !answer,
    prompt: "Where were you at midnight? One of your rules counts that way.",
  };
}

/** "This day counts for both." when one day has two places ticked. */
export const countsForBoth = (ticked: number, total: number) =>
  ticked === 2 && total === 1 ? "This day counts for both." : null;
