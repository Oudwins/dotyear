import type { Day } from "./model";
import { dateRange } from "./dates";

/** The mockup's year: where you were in 2026, today being 1 Dec 2026. */
export const TODAY = "2026-12-01";

const STAYS: [string, string, string][] = [
  ["TH", "2026-01-01", "2026-02-27"],
  ["MX", "2026-02-27", "2026-03-20"],
  ["ES", "2026-04-15", "2026-07-01"],
  ["GB", "2026-07-01", "2026-07-31"],
  ["PT", "2026-08-01", "2026-09-02"],
  ["ES", "2026-09-02", "2026-10-16"],
  ["PT", "2026-11-01", "2026-11-14"],
  ["ES", "2026-11-14", "2026-12-01"],
];

export function mockDays(extra: Record<string, string[]> = {}) {
  const map = new Map<string, Day>();
  const get = (date: string) => {
    let d = map.get(date);
    if (!d) {
      d = { date, places: [], habits: [] };
      map.set(date, d);
    }
    return d;
  };
  for (const [code, from, to] of STAYS)
    for (const date of dateRange(from, to)) get(date).places.push(code);
  for (const [habit, dates] of Object.entries(extra))
    for (const date of dates) get(date).habits.push(habit);
  return map;
}
