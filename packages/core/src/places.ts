import type { CountryCode } from "./countries";
import type { ISODate } from "./dates";
import type { Day } from "./model";
import type { Stay } from "./rules";
import { countryName } from "./countries";
import {
  dateParts,
  formatShort,
  formatShortIn,
  fromDayNum,
  toDayNum,
} from "./dates";
import { runs } from "./rules";

/**
 * Where you were, per country. Stays are runs of consecutive days, so a day
 * trip out and back splits a stay.
 */
export function countryPresence(
  code: CountryCode,
  days: Iterable<Day>,
  today: ISODate,
) {
  const nums: number[] = [];
  for (const d of days)
    if (d.date <= today && d.places.includes(code)) nums.push(toDayNum(d.date));
  nums.sort((a, b) => a - b);
  const stays: Stay[] = runs(nums).map((r) => ({
    from: fromDayNum(r.from),
    to: fromDayNum(r.to),
    length: r.to - r.from + 1,
  }));
  const last = stays[stays.length - 1] ?? null;
  const here = last?.to === today;
  return {
    dates: new Set(nums.map(fromDayNum)),
    stays,
    here,
    currentStay: here ? last : null,
    lastStay: last,
    lastDate: last?.to ?? null,
    inYear: (year: number) =>
      nums.filter((n) => dateParts(fromDayNum(n)).year === year).length,
  };
}

export type CountryPresence = ReturnType<typeof countryPresence>;

/** "Here now, day 18 of this stay", "Last here 14 Nov". */
export function presenceLine(p: CountryPresence, today: ISODate) {
  if (p.currentStay)
    return `Here now, day ${p.currentStay.length} of this stay`;
  if (p.lastDate)
    return `Last here ${formatShortIn(p.lastDate, dateParts(today).year)}`;
  return "No days logged yet";
}

/** "58 days this year, last stay 1 Jan to 27 Feb". */
export function presenceSummary(p: CountryPresence, today: ISODate) {
  const year = dateParts(today).year;
  const n = p.inYear(year);
  const count = `${n} ${n === 1 ? "day" : "days"} this year`;
  if (!p.lastStay) return count;
  const s = p.lastStay;
  const stay =
    s.from === s.to
      ? `last here ${formatShortIn(s.from, year)}`
      : `last stay ${formatShortIn(s.from, year)} to ${formatShortIn(s.to, year)}`;
  return `${count}, ${stay}`;
}

/** Headline for the "Where you were" card. */
export function whereNowLine(days: ReadonlyMap<ISODate, Day>, today: ISODate) {
  const todays = days.get(today)?.places ?? [];
  if (todays.length === 1) {
    const code = todays[0] ?? "";
    const p = countryPresence(code, days.values(), today);
    return {
      codes: todays,
      text: `In ${countryName(code)}, day ${p.currentStay?.length ?? 1} of this stay`,
    };
  }
  if (todays.length > 1)
    return {
      codes: todays,
      text: `In ${todays.map(countryName).join(" and ")} today`,
    };
  let latest: Day | undefined;
  for (const d of days.values())
    if (d.places.length && d.date < today && (!latest || d.date > latest.date))
      latest = d;
  if (!latest) return { codes: [], text: "Nothing logged yet" };
  return {
    codes: latest.places,
    text: `Last logged in ${latest.places.map(countryName).join(" and ")} on ${formatShort(latest.date)}`,
  };
}
