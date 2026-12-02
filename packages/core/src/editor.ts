import type { Aim, Period, Rule } from "./model";
import { countryName, SCHENGEN } from "./countries";
import { daysInMonth, MONTHS } from "./dates";
import { ruleTarget } from "./rules";

/**
 * Choices, wording and checks for the rule editor, shared by both apps.
 */

export const PERIOD_CHOICES = [
  { value: "calendar", label: "Calendar year" },
  { value: "from-date", label: "Year from a date" },
  { value: "rolling", label: "Rolling window" },
  { value: "stay", label: "Each stay" },
] as const;
export type PeriodChoice = (typeof PERIOD_CHOICES)[number]["value"];

export function periodChoice(p: Period): PeriodChoice {
  if (p.kind === "year") return p.starts === "01-01" ? "calendar" : "from-date";
  return p.kind;
}

/** The period a choice starts with: the UK tax year, a 180-day window. */
export function periodFor(choice: PeriodChoice): Period {
  if (choice === "calendar") return { kind: "year", starts: "01-01" };
  if (choice === "from-date") return { kind: "year", starts: "04-06" };
  if (choice === "rolling") return { kind: "rolling", days: 180 };
  return { kind: "stay" };
}

/** Month and day of a year that starts on another date. */
export function yearStartOf(p: Period) {
  const [month = 1, day = 1] =
    p.kind === "year" ? p.starts.split("-").map(Number) : [];
  return { month, day };
}

/** Days a year can start on in a month (no 29 Feb: it isn't in every year). */
export const startDaysIn = (month: number) => daysInMonth(2001, month);

/** A year start, with the day kept within the month. */
export function yearStartPeriod(month: number, day: number): Period {
  const d = Math.min(day, startDaysIn(month));
  return {
    kind: "year",
    starts: `${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  };
}

export const MONTH_CHOICES = MONTHS.map((label, i) => ({
  value: i + 1,
  label,
}));

/** Alert choices: days before a limit, or spare days for a goal. */
export function alertChoices(aim: Aim) {
  const values =
    aim === "stay-under" ? [null, 3, 5, 7, 10, 14, 30] : [null, 0, 14, 30];
  return values.map((value) => ({ value, label: alertLabel(aim, value) }));
}

export function alertLabel(aim: Aim, value: number | null) {
  if (value === null) return "Off";
  if (aim === "stay-under") return `${value} days before`;
  return value === 0 ? "If I fall behind" : `With ${value} days to spare`;
}

/** The alert a rule gets when its aim changes. */
export const defaultAlert = (aim: Aim) => (aim === "reach" ? 0 : 14);

export function isSchengenGroup(countries: string[]) {
  return (
    countries.length === SCHENGEN.length &&
    SCHENGEN.every((c) => countries.includes(c))
  );
}

/** "Portugal", "3 countries", "29 Schengen countries". */
export function countriesLabel(countries: string[]) {
  if (isSchengenGroup(countries))
    return `${SCHENGEN.length} Schengen countries`;
  if (countries.length === 1) return countryName(countries[0] ?? "");
  return `${countries.length} countries`;
}

/** Flags to show next to the countries: the edited country first. */
export function countriesFlags(countries: string[], first: string) {
  return [...countries]
    .sort((a, b) => Number(b === first) - Number(a === first))
    .slice(0, 3);
}

/** The help under the rule's fields. */
export function ruleHelp(rule: Rule) {
  const parts: string[] = [];
  if (rule.countries.length > 1)
    parts.push(
      "A day in any of these countries counts once, even if you were in two of them that day.",
    );
  parts.push(
    rule.dayCounts === "any-time"
      ? "Arrival and departure days both count."
      : "A day counts where you were at the end of it. The log asks when a day has two places.",
  );
  if (
    rule.aim === "reach" &&
    rule.period.kind !== "year" &&
    rule.alert !== null &&
    !rule.validTo
  )
    parts.push("Alerts for this goal need an end date under In force.");
  return parts.join(" ");
}

/** What stops a rule from being saved, if anything. */
export function ruleProblems(rule: Rule) {
  const problems: string[] = [];
  if (!rule.name.trim()) problems.push("Give the rule a name.");
  if (!rule.countries.length) problems.push("Pick at least one country.");
  if (rule.days < 1) problems.push("The number of days must be at least 1.");
  if (rule.period.kind === "rolling" && ruleTarget(rule) > rule.period.days)
    problems.push(
      `${ruleTarget(rule)} days can't fit in a ${rule.period.days}-day window. Make the window longer or the days fewer.`,
    );
  if (rule.period.kind === "year") {
    const { month, day } = yearStartOf(rule.period);
    if (month < 1 || month > 12 || day < 1 || day > startDaysIn(month))
      problems.push("The year can't start on that date.");
  }
  if (rule.validFrom && rule.validTo && rule.validTo < rule.validFrom)
    problems.push("The end date is before the start date.");
  return problems;
}
