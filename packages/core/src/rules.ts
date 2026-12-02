import type { ISODate } from "./dates";
import type { Day, Period, Rule } from "./model";
import {
  dateParts,
  daysInMonth,
  formatFull,
  formatMonthDay,
  formatShort,
  formatShortIn,
  fromDayNum,
  isoDate,
  toDayNum,
} from "./dates";

/** Day numbers a rule counts, up to today and within the dates it's in force. */
export function countedDays(rule: Rule, days: Iterable<Day>, today: ISODate) {
  const covers = new Set(rule.countries);
  const last = toDayNum(
    rule.validTo && rule.validTo < today ? rule.validTo : today,
  );
  const first = rule.validFrom ? toDayNum(rule.validFrom) : -Infinity;
  const out = new Set<number>();
  for (const day of days) {
    const n = toDayNum(day.date);
    if (n > last || n < first) continue;
    if (dayCounts(rule, day, covers)) out.add(n);
  }
  return out;
}

function dayCounts(rule: Rule, day: Day, covers: Set<string>) {
  if (rule.dayCounts === "midnight") {
    // Without an answer for a day in several places, fall back to presence.
    const midnight =
      day.midnight ?? (day.places.length === 1 ? day.places[0] : undefined);
    if (midnight) return covers.has(midnight);
  }
  return day.places.some((p) => covers.has(p));
}

/** Start (day number) of the year period containing day n. */
function yearStart(starts: string, n: number) {
  const [m = 1, d = 1] = starts.split("-").map(Number);
  const at = (year: number) =>
    toDayNum(isoDate(year, m, Math.min(d, daysInMonth(year, m))));
  const { year } = dateParts(fromDayNum(n));
  const s = at(year);
  return s <= n ? s : at(year - 1);
}

function yearEnd(starts: string, n: number) {
  return yearStart(starts, yearStart(starts, n) + 370) - 1;
}

/** Runs of consecutive day numbers, oldest first. */
export function runs(sorted: number[]) {
  const out: { from: number; to: number }[] = [];
  for (const n of sorted) {
    const last = out[out.length - 1];
    if (last?.to === n - 1) last.to = n;
    else out.push({ from: n, to: n });
  }
  return out;
}

/** The number at which the rule matters: max days for a limit, days needed for a goal. */
export function ruleTarget(rule: Pick<Rule, "aim" | "days" | "crossedAt">) {
  const moreThan = rule.crossedAt === "more-than";
  if (rule.aim === "stay-under") return moreThan ? rule.days : rule.days - 1;
  return moreThan ? rule.days + 1 : rule.days;
}

export type RuleState = "ok" | "warn" | "over" | "reached" | "behind" | "off";

export interface Stay {
  from: ISODate;
  to: ISODate;
  length: number;
}

export interface RuleStatus {
  rule: Rule;
  isLimit: boolean;
  inForce: boolean;
  state: RuleState;
  used: number;
  target: number;
  /** Limits: days you can still spend (negative when over). */
  left: number;
  /** Goals: days still needed. */
  toGo: number;
  /** Today counts for this rule. */
  here: boolean;
  /** Year periods: the whole current period. Rolling: the window ending today. */
  window: { from: ISODate; to: ISODate } | null;
  /** Year periods: when the count starts again. */
  resetsOn: ISODate | null;
  /** Stay rules: the stay running today, and the latest one. */
  currentStay: Stay | null;
  lastStay: Stay | null;
  /** Rolling windows: when the days now in the window drop out. */
  dropOuts: { from: ISODate; to: ISODate; count: number }[];
  /** Limits: if you're there every day from today, the last day before crossing it. Null if it never comes. */
  canStayUntil: ISODate | null;
  /** Limits: you're not there today, and arriving today would already cross it. */
  crossesToday: boolean;
  /** Year periods: staying to `canStayUntil` doesn't cross it before the reset. */
  safeUntilReset: boolean;
  /** Goals: the earliest date you could reach it being there every day from tomorrow. */
  earliestReach: ISODate | null;
  /** Goals with a deadline: days to spare (negative when out of reach). */
  spare: number | null;
  deadline: ISODate | null;
}

/**
 * Works out where a rule stands today, plus forecasts. Every figure comes from
 * the logged days.
 */
export function evaluateRule(rule: Rule, days: Iterable<Day>, today: ISODate) {
  const counted = countedDays(rule, days, today);
  const T = toDayNum(today);
  const period = rule.period;
  const target = ruleTarget(rule);
  const isLimit = rule.aim === "stay-under";

  // Projected days only count while the rule is in force.
  const validFrom = rule.validFrom ? toDayNum(rule.validFrom) : -Infinity;
  const validTo = rule.validTo ? toDayNum(rule.validTo) : Infinity;
  // Counted days in order, so counting a span is two binary searches.
  const sorted = [...counted].sort((a, b) => a - b);
  const below = (n: number) => {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((sorted[mid] ?? 0) < n) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const countedIn = (a: number, b: number) =>
    b < a ? 0 : below(b + 1) - below(a);

  const countAt = (d: number, extra?: [number, number]) => {
    const lo = extra ? Math.max(extra[0], validFrom) : 0;
    const hi = extra ? Math.min(extra[1], validTo) : -1;
    if (period.kind === "stay") {
      const has = (n: number) => counted.has(n) || (n >= lo && n <= hi);
      let n = d;
      while (has(n)) n--;
      return d - n;
    }
    const from =
      period.kind === "year"
        ? yearStart(period.starts, d)
        : d - period.days + 1;
    // Logged days in the period, plus projected days not already logged.
    const a = Math.max(from, lo);
    const b = Math.min(d, hi);
    const projected = b >= a ? b - a + 1 - countedIn(a, b) : 0;
    return countedIn(from, d) + projected;
  };

  const firstDay = (from: number, to: number, test: (d: number) => boolean) => {
    for (let d = from; d <= to; d++) if (test(d)) return d;
    return null;
  };

  const horizon =
    period.kind === "year"
      ? yearEnd(period.starts, T)
      : period.kind === "rolling"
        ? T + period.days + target + 1
        : T + target + 1;

  const used = countAt(T);
  const here = counted.has(T);
  const inForce =
    (!rule.validFrom || rule.validFrom <= today) &&
    (!rule.validTo || rule.validTo >= today);

  const allRuns = runs(sorted);
  const toStay = (r: { from: number; to: number }): Stay => ({
    from: fromDayNum(r.from),
    to: fromDayNum(r.to),
    length: r.to - r.from + 1,
  });
  const latest = allRuns[allRuns.length - 1];
  const lastStay = latest ? toStay(latest) : null;
  const currentStay = latest?.to === T ? toStay(latest) : null;

  let window: RuleStatus["window"] = null;
  let resetsOn: ISODate | null = null;
  if (period.kind === "year") {
    const end = yearEnd(period.starts, T);
    window = {
      from: fromDayNum(yearStart(period.starts, T)),
      to: fromDayNum(end),
    };
    resetsOn = fromDayNum(end + 1);
  } else if (period.kind === "rolling") {
    window = { from: fromDayNum(T - period.days + 1), to: today };
  }

  const dropOuts =
    period.kind === "rolling"
      ? runs(sorted.filter((n) => n > T - period.days)).map((r) => ({
          from: fromDayNum(r.from + period.days),
          to: fromDayNum(r.to + period.days),
          count: r.to - r.from + 1,
        }))
      : [];

  let canStayUntil: ISODate | null = null;
  let crossesToday = false;
  let safeUntilReset = false;
  let earliestReach: ISODate | null = null;
  let spare: number | null = null;
  let deadline: ISODate | null = null;
  let state: RuleState;

  if (isLimit) {
    if (used <= target) {
      const crossing = firstDay(T, horizon, (d) => countAt(d, [T, d]) > target);
      if (crossing === T) crossesToday = true;
      else if (crossing !== null) canStayUntil = fromDayNum(crossing - 1);
      else if (period.kind === "year") {
        canStayUntil = fromDayNum(horizon);
        safeUntilReset = true;
      }
    }
    const left = target - used;
    state =
      used > target
        ? "over"
        : rule.alert !== null && left <= rule.alert
          ? "warn"
          : "ok";
  } else {
    if (used < target) {
      const reach = firstDay(
        T + 1,
        Math.min(horizon, validTo),
        (d) => countAt(d, [T + 1, d]) >= target,
      );
      earliestReach = reach === null ? null : fromDayNum(reach);
    }
    // The end of the period, or the rule's end date if that comes first.
    const end = Math.min(
      period.kind === "year" ? yearEnd(period.starts, T) : Infinity,
      validTo,
    );
    deadline = Number.isFinite(end) ? fromDayNum(end) : null;
    if (deadline && used < target) {
      spare =
        earliestReach && earliestReach <= deadline
          ? toDayNum(deadline) - toDayNum(earliestReach)
          : -1;
    }
    state =
      used >= target
        ? "reached"
        : spare !== null &&
            (spare < 0 || (rule.alert !== null && spare <= rule.alert))
          ? "behind"
          : "ok";
  }
  if (!inForce) state = "off";

  const status: RuleStatus = {
    rule,
    isLimit,
    inForce,
    state,
    used,
    target,
    left: target - used,
    toGo: Math.max(0, target - used),
    here,
    window,
    resetsOn,
    currentStay,
    lastStay,
    dropOuts,
    canStayUntil,
    crossesToday,
    safeUntilReset,
    earliestReach,
    spare,
    deadline,
  };

  /** The count on `until` if you're there every day from today. Year periods stop at their end. */
  const forecast = (until: ISODate) => {
    let u = Math.max(T, toDayNum(until));
    if (period.kind === "year") u = Math.min(u, yearEnd(period.starts, T));
    return { date: fromDayNum(u), count: countAt(u, [T, u]) };
  };

  /** Whether the rule counts this day. */
  const isCounted = (date: ISODate) => counted.has(toDayNum(date));

  return { status, forecast, isCounted };
}

/** Sort key: the rule that most needs attention comes first. */
function attention(s: RuleStatus) {
  const group = {
    over: 0,
    warn: 1,
    behind: 2,
    ok: s.isLimit ? 3 : 4,
    reached: 5,
    off: 6,
  }[s.state];
  const fraction = s.target > 0 ? s.used / s.target : 0;
  return [group, -fraction] as const;
}

/** The rule Home shows for a country: the limit closest to being crossed, or a goal. */
export function primaryRule(statuses: RuleStatus[]) {
  return [...statuses].sort((a, b) => {
    const [ga, fa] = attention(a);
    const [gb, fb] = attention(b);
    return ga - gb || fa - fb;
  })[0];
}

/* ---------- wording ---------- */

const windowPhrase = (days: number) =>
  days === 365 ? "12 months" : `${days} days`;

export function thresholdPhrase(rule: Pick<Rule, "days" | "crossedAt">) {
  return rule.crossedAt === "more-than"
    ? `More than ${rule.days}`
    : `${rule.days} or more`;
}

export function periodLabel(period: Period) {
  if (period.kind === "year")
    return period.starts === "01-01"
      ? "Calendar year"
      : `Year from ${formatMonthDay(period.starts)}`;
  if (period.kind === "rolling") return "Rolling window";
  return "Each stay";
}

function yearRange(starts: string) {
  const [m = 1, d = 1] = starts.split("-").map(Number);
  const end = fromDayNum(toDayNum(isoDate(2001, m, d)) - 1);
  return `${formatMonthDay(starts)} to ${formatShort(end)}`;
}

/** "183 days per calendar year", "90 days in any 180 days", "30 days per stay". */
export function ruleSummary(rule: Pick<Rule, "days" | "period">) {
  const p = rule.period;
  if (p.kind === "year")
    return p.starts === "01-01"
      ? `${rule.days} days per calendar year`
      : `${rule.days} days per year from ${formatMonthDay(p.starts)}`;
  if (p.kind === "rolling")
    return `${rule.days} days in any ${windowPhrase(p.days)}`;
  return `${rule.days} days per stay`;
}

/** "Crossed at more than 183 days, 1 Jan to 31 Dec". */
export function ruleDescription(rule: Rule) {
  const verb = rule.aim === "stay-under" ? "Crossed at" : "Reached at";
  const threshold = thresholdPhrase(rule).toLowerCase();
  const p = rule.period;
  const when =
    p.kind === "year"
      ? `, ${yearRange(p.starts)}`
      : p.kind === "rolling"
        ? ` in any ${windowPhrase(p.days)}`
        : " in one stay";
  return `${verb} ${threshold} days${when}`;
}

/** Text around a rule's count, for the rule card, Home and the rule list. */
export function ruleWording(s: RuleStatus) {
  const p = s.rule.period;
  const calendarYear = p.kind === "year" && p.starts === "01-01";
  const stayAway = p.kind === "stay" && !s.here;

  let of: string;
  if (p.kind === "stay")
    of = s.here ? `of ${s.target} days this stay` : "Not there now";
  else if (p.kind === "rolling")
    of = `of ${s.target} days in the last ${windowPhrase(p.days)}`;
  else if (s.isLimit) of = `of ${s.target} days used`;
  else
    of = calendarYear
      ? `of ${s.target} days this year`
      : `of ${s.target} days since ${formatShort(s.window?.from ?? "")}`;

  let left: string;
  let short: string;
  let home: string;
  if (!s.inForce) {
    left = short = home = "Not in force today";
  } else if (!s.isLimit) {
    left = short = home = s.state === "reached" ? "Reached" : `${s.toGo} to go`;
  } else if (stayAway) {
    left = home = s.lastStay
      ? `Not there now, last stay ${s.lastStay.length} days`
      : "Not there now";
    short = "Not there now";
  } else if (s.left < 0) {
    left = short = home = `Over by ${-s.left}`;
  } else {
    short = `${s.left} left`;
    if (p.kind === "year") {
      left = `${s.left} left, resets ${formatShort(s.resetsOn ?? "")}`;
      home = calendarYear
        ? `${s.left} left this year`
        : `${s.left} left until ${formatShort(s.window?.to ?? "")}`;
    } else if (p.kind === "stay") {
      left = home = `${s.left} left this stay`;
    } else {
      left = `${s.left} left`;
      home = `${s.left} left right now`;
    }
  }

  return { of, left, short, home, summary: ruleSummary(s.rule) };
}

/** The line on a rule card's right: forecast, window start or deadline. */
export function ruleAside(
  s: RuleStatus,
  forecast?: { date: ISODate; count: number },
) {
  const p = s.rule.period;
  if (!s.isLimit) {
    if (p.kind === "rolling")
      return `Since ${formatFull(s.window?.from ?? "")}`;
    if (s.deadline) return `Ends ${formatShort(s.deadline)}`;
    return "";
  }
  if (forecast)
    return `If you stay to ${formatShort(forecast.date)}: ${forecast.count}`;
  return "";
}

/** One sentence on how long you could stay, for limits. */
export function stayAdvice(s: RuleStatus, today: ISODate) {
  if (!s.isLimit || !s.inForce) return null;
  if (s.state === "over") return "You're over this limit.";
  if (s.crossesToday) return "Arriving today would cross it.";
  if (!s.canStayUntil) return null;
  const { year } = dateParts(today);
  const date =
    dateParts(s.canStayUntil).year === year
      ? formatShort(s.canStayUntil)
      : formatFull(s.canStayUntil);
  if (s.safeUntilReset)
    return `Stay every day until ${date} and you'd still be under it when it resets.`;
  const verb = s.here ? "Stay" : "Arrive today and stay";
  return `${verb} up to ${date} without crossing it.`;
}

/** One sentence on the earliest date a goal could be reached. */
export function reachAdvice(s: RuleStatus) {
  if (s.isLimit || s.state === "reached") return null;
  if (!s.earliestReach)
    return s.rule.period.kind === "year"
      ? "Out of reach for this period, even if you were there every day from tomorrow."
      : null;
  return `Be there every day from tomorrow and you'd reach it on ${formatFull(s.earliestReach)}.`;
}

/** "The last 12 months", "The last 180 days" over a rolling window's heatmap. */
export function windowTitle(days: number) {
  return `The last ${windowPhrase(days)}`;
}

/** "33 days drop out", "1 Aug to 2 Sep 2027". */
export function dropOutWording(d: {
  from: ISODate;
  to: ISODate;
  count: number;
}) {
  const toYear = dateParts(d.to).year;
  return {
    title: d.count === 1 ? "1 day drops out" : `${d.count} days drop out`,
    dates:
      d.from === d.to
        ? formatFull(d.from)
        : `${formatShortIn(d.from, toYear)} to ${formatFull(d.to)}`,
  };
}
