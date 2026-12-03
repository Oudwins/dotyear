import type { CountryCode } from "./countries";
import type { ISODate } from "./dates";
import type { Country, Day, Habit } from "./model";
import { dateParts } from "./dates";
import { habitDates, habitStats } from "./habits";
import { tint } from "./palette";
import { countryPresence } from "./places";
import { evaluateRule, primaryRule, ruleWording } from "./rules";

/**
 * Figures each screen needs, worked out in one place so both apps show the
 * same numbers.
 */

export function habitView(
  habit: Habit,
  days: Iterable<Day>,
  today: ISODate,
  year = dateParts(today).year,
) {
  const list = [...days];
  const dates = habitDates(habit.id, list, today);
  const stats = habitStats(habit, dates, today, year);
  // Days ahead of today it's logged on: plans, which the stats leave out.
  const planned = new Set<ISODate>();
  for (const d of list)
    if (d.date > today && d.habits.includes(habit.id)) planned.add(d.date);
  return { habit, dates, logged: new Set(dates), planned, stats };
}

export type HabitView = ReturnType<typeof habitView>;

export function countryView(
  country: Country,
  days: Iterable<Day>,
  today: ISODate,
) {
  const list = [...days];
  const presence = countryPresence(country.code, list, today);
  const evaluated = country.rules.map((r) => evaluateRule(r, list, today));
  const statuses = evaluated.map((e) => e.status);
  const primary = primaryRule(statuses);
  return {
    country,
    presence,
    evaluated,
    statuses,
    primary,
    wording: primary ? ruleWording(primary) : null,
  };
}

export type CountryView = ReturnType<typeof countryView>;

/** For each year with anything logged (and the current one): which months have entries. */
export function yearStrips(days: Iterable<Day>, currentYear: number) {
  const months = new Map<number, boolean[]>();
  for (const d of days) {
    if (!d.places.length && !d.habits.length) continue;
    const { year, month } = dateParts(d.date);
    const strip = months.get(year) ?? Array<boolean>(12).fill(false);
    strip[month - 1] = true;
    months.set(year, strip);
  }
  // Next year too, to plan ahead.
  const years = [...months.keys(), currentYear, currentYear + 1];
  const first = Math.min(...years);
  const last = Math.max(...years);
  const out: { year: number; months: boolean[]; any: boolean }[] = [];
  for (let y = first; y <= last; y++) {
    const strip = months.get(y) ?? Array<boolean>(12).fill(false);
    out.push({ year: y, months: strip, any: strip.some(Boolean) });
  }
  return out;
}

export interface DayLook {
  places: { code: CountryCode; color: string; tint: string }[];
  habits: { id: string; color: string; ring: boolean; name: string }[];
}

const NO_LOOK: DayLook = { places: [], habits: [] };

/** Colors for one day on the calendars: places as backgrounds, habits as dots. */
export function dayLook(
  day: Day | undefined,
  countries: ReadonlyMap<CountryCode, Country>,
  habits: ReadonlyMap<string, Habit>,
): DayLook {
  if (!day) return NO_LOOK;
  return {
    places: day.places.map((code) => {
      const color = countries.get(code)?.color ?? "#9AA6AE";
      return { code, color, tint: tint(color) };
    }),
    habits: day.habits.flatMap((id) => {
      const h = habits.get(id);
      return h
        ? [{ id, color: h.color, ring: h.kind === "avoid", name: h.name }]
        : [];
    }),
  };
}

/** The countries and habits on the calendar's key: those logged in the year. */
export function yearKey(
  snap: {
    days: ReadonlyMap<string, Day>;
    countries: Country[];
    habits: Habit[];
  },
  year: number,
) {
  const inYear = [...snap.days.values()].filter(
    (d) => dateParts(d.date).year === year,
  );
  return {
    countries: snap.countries.filter((c) =>
      inYear.some((d) => d.places.includes(c.code)),
    ),
    habits: snap.habits.filter((h) =>
      inYear.some((d) => d.habits.includes(h.id)),
    ),
  };
}

/* ---------- per-snapshot cache ---------- */

interface SnapshotLike {
  days: ReadonlyMap<ISODate, Day>;
  habits: Habit[];
  countries: Country[];
  habitsById: ReadonlyMap<string, Habit>;
  countriesByCode: ReadonlyMap<CountryCode, Country>;
}

const caches = new WeakMap<object, Map<string, unknown>>();

/** Works something out once per snapshot (and key), however many screens ask. */
function cached<T>(snap: object, key: string, make: () => T): T {
  let cache = caches.get(snap);
  if (!cache) {
    cache = new Map();
    caches.set(snap, cache);
  }
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

/**
 * Every habit's and country's figures for today. Computed once per data
 * change and shared by Home, the sidebar and the detail pages.
 */
export function snapshotViews(snap: SnapshotLike, today: ISODate) {
  return cached(snap, `views:${today}`, () => {
    const list = [...snap.days.values()];
    return {
      habits: new Map(
        snap.habits.map((h) => [h.id, habitView(h, list, today)]),
      ),
      countries: new Map(
        snap.countries.map((c) => [c.code, countryView(c, list, today)]),
      ),
    };
  });
}

/** How each day looks on the calendars, worked out once per data change. */
export function dayLooks(snap: SnapshotLike) {
  // The same function until the data changes, so memoized views can rely on it.
  return cached(snap, "looks", () => {
    const looks = new Map<ISODate, DayLook>();
    for (const [date, day] of snap.days)
      looks.set(date, dayLook(day, snap.countriesByCode, snap.habitsById));
    return (date: ISODate) => looks.get(date) ?? NO_LOOK;
  });
}
