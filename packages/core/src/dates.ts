/**
 * Calendar days. Everything is tracked by calendar day with no time of day,
 * so dates are plain "YYYY-MM-DD" strings and arithmetic happens on day
 * numbers (days since 1970-01-01), never on local Date objects.
 */

/** A calendar day, "YYYY-MM-DD". */
export type ISODate = string;

const MS_PER_DAY = 86_400_000;

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
/** Monday first. */
export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
export const WEEKDAYS_SHORT = WEEKDAYS.map((d) => d.slice(0, 3));
export const WEEKDAY_LETTERS = WEEKDAYS.map((d) => d.slice(0, 1));

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(year: number, month: number, day: number): ISODate {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function dateParts(date: ISODate) {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10)),
  };
}

export function toDayNum(date: ISODate) {
  const { year, month, day } = dateParts(date);
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

export function fromDayNum(n: number): ISODate {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Today on this device, in its own time zone. */
export function todayISO(now = new Date()) {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(date: ISODate, n: number) {
  return fromDayNum(toDayNum(date) + n);
}

/** Days from a to b (positive when b is later). */
export function daysBetween(a: ISODate, b: ISODate) {
  return toDayNum(b) - toDayNum(a);
}

/** 0 for Monday … 6 for Sunday. */
export function weekday(date: ISODate) {
  return (new Date(toDayNum(date) * MS_PER_DAY).getUTCDay() + 6) % 7;
}

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function daysInYear(year: number) {
  return daysBetween(isoDate(year, 1, 1), isoDate(year + 1, 1, 1));
}

/** Every date from a to b, both included. */
export function dateRange(a: ISODate, b: ISODate) {
  const start = toDayNum(a);
  const end = toDayNum(b);
  const out: ISODate[] = [];
  for (let n = start; n <= end; n++) out.push(fromDayNum(n));
  return out;
}

/** "14 Nov" */
export function formatShort(date: ISODate) {
  const { month, day } = dateParts(date);
  return `${day} ${MONTHS_SHORT[month - 1]}`;
}

/** "14 Nov 2026" */
export function formatFull(date: ISODate) {
  return `${formatShort(date)} ${dateParts(date).year}`;
}

/** "14 Nov", or "14 Nov 2025" when not in the given year. */
export function formatShortIn(date: ISODate, year: number) {
  return dateParts(date).year === year ? formatShort(date) : formatFull(date);
}

/** "Thu 19 Nov" */
export function formatWithWeekday(date: ISODate) {
  return `${WEEKDAYS_SHORT[weekday(date)]} ${formatShort(date)}`;
}

/** "Saturday 14 November" */
export function formatLong(date: ISODate) {
  const { month, day } = dateParts(date);
  return `${WEEKDAYS[weekday(date)]} ${day} ${MONTHS[month - 1]}`;
}

/** "1–14 Nov", "28 Nov – 3 Dec", "28 Dec 2026 – 3 Jan 2027". */
export function formatRange(a: ISODate, b: ISODate) {
  if (a === b) return formatShort(a);
  const pa = dateParts(a);
  const pb = dateParts(b);
  if (pa.year !== pb.year) return `${formatFull(a)} – ${formatFull(b)}`;
  if (pa.month === pb.month)
    return `${pa.day}–${pb.day} ${MONTHS_SHORT[pa.month - 1]}`;
  return `${formatShort(a)} – ${formatShort(b)}`;
}

/** "6 Apr" from a "MM-DD" month-day. */
export function formatMonthDay(monthDay: string) {
  const [m, d] = monthDay.split("-").map(Number);
  return `${d ?? 1} ${MONTHS_SHORT[(m ?? 1) - 1]}`;
}

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/** Cells of a month view, Monday first, padded with days of the months around it. */
export function monthCells(year: number, month: number) {
  const first = isoDate(year, month, 1);
  const lead = weekday(first);
  const total = Math.ceil((lead + daysInMonth(year, month)) / 7) * 7;
  const start = toDayNum(first) - lead;
  return Array.from({ length: total }, (_, k) => {
    const date = fromDayNum(start + k);
    return { date, inMonth: dateParts(date).month === month };
  });
}

/**
 * A heatmap of days from `from` to `to`: one column per week (Monday first),
 * seven rows. `lead` empty cells come before the first day.
 */
export function heatmapLayout(
  from: ISODate,
  to: ISODate,
  fullMonthNames = false,
) {
  const lead = weekday(from);
  const days = dateRange(from, to);
  const columns = Math.ceil((lead + days.length) / 7);
  const months: { label: string; column: number }[] = [];
  days.forEach((date, i) => {
    const { month, day } = dateParts(date);
    if (day === 1 || (i === 0 && day < 20)) {
      const name = fullMonthNames
        ? (MONTHS_SHORT[month - 1] ?? "")
        : (MONTHS[month - 1] ?? "").slice(0, 1);
      months.push({ label: name, column: Math.floor((lead + i) / 7) });
    }
  });
  return { lead, days, columns, months };
}

export function yearBounds(year: number) {
  return { from: isoDate(year, 1, 1), to: isoDate(year, 12, 31) };
}
