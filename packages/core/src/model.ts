import type { CountryCode } from "./countries";
import type { ISODate } from "./dates";
import { SCHENGEN } from "./countries";

/**
 * A logged day: the only record of what happened. Counts, stays, streaks and
 * "days since" are all worked out from these.
 */
export interface Day {
  date: ISODate;
  /** Every country you were in that day. */
  places: CountryCode[];
  /** Where you were at midnight, only asked for when a rule counts at midnight. */
  midnight?: CountryCode;
  /** Ids of every habit logged that day. */
  habits: string[];
}

/** "do": days since you last did it. "avoid": days without it. */
export type HabitKind = "do" | "avoid";

export interface Habit {
  id: string;
  name: string;
  kind: HabitKind;
  color: string;
  /** Flag the habit once this many days pass without it (kind "do"). */
  remindAfter: number | null;
  showOnHome: boolean;
  createdAt: ISODate;
}

/** A limit to stay under, or a goal to reach. */
export type Aim = "stay-under" | "reach";
/** Crossed at more than `days`, or at `days` or more. */
export type CrossedAt = "more-than" | "at-least";
export type Period =
  /** A year starting on "MM-DD"; "01-01" is the calendar year. */
  | { kind: "year"; starts: string }
  | { kind: "rolling"; days: number }
  | { kind: "stay" };
export type DayCounts = "any-time" | "midnight";
export type RulePreset = "tax" | "schengen" | "stay" | "custom";

export interface Rule {
  id: string;
  name: string;
  preset: RulePreset;
  aim: Aim;
  /** One country, or a group counted together (a day counts once). */
  countries: CountryCode[];
  days: number;
  crossedAt: CrossedAt;
  period: Period;
  dayCounts: DayCounts;
  /** Limits: warn this many days before. Goals: warn when this few spare days are left. */
  alert: number | null;
  validFrom: ISODate | null;
  validTo: ISODate | null;
  /** Anything the model can't express. */
  note: string;
}

export interface Country {
  code: CountryCode;
  color: string;
  rules: Rule[];
  createdAt: ISODate;
}

export const CALENDAR_YEAR: Period = { kind: "year", starts: "01-01" };

export function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** Presets fill in common rules; Schengen fixes the aim to "stay-under". */
export const PRESETS: Record<
  RulePreset,
  {
    label: string;
    fixedAim?: Aim;
    make: (country: CountryCode) => Omit<Rule, "id">;
  }
> = {
  tax: {
    label: "Tax residency",
    make: (country) => ({
      name: "Tax residency",
      preset: "tax",
      aim: "stay-under",
      countries: [country],
      days: 183,
      crossedAt: "more-than",
      period: CALENDAR_YEAR,
      dayCounts: "any-time",
      alert: 14,
      validFrom: null,
      validTo: null,
      note: "",
    }),
  },
  schengen: {
    label: "Schengen",
    fixedAim: "stay-under",
    make: () => ({
      name: "Schengen short stay",
      preset: "schengen",
      aim: "stay-under",
      countries: [...SCHENGEN],
      days: 90,
      crossedAt: "more-than",
      period: { kind: "rolling", days: 180 },
      dayCounts: "any-time",
      alert: 10,
      validFrom: null,
      validTo: null,
      note: "",
    }),
  },
  stay: {
    label: "Each stay",
    make: (country) => ({
      name: "Visa-free stay",
      preset: "stay",
      aim: "stay-under",
      countries: [country],
      days: 30,
      crossedAt: "more-than",
      period: { kind: "stay" },
      dayCounts: "any-time",
      alert: 5,
      validFrom: null,
      validTo: null,
      note: "",
    }),
  },
  custom: {
    label: "Custom",
    make: (country) => ({
      name: "My limit",
      preset: "custom",
      aim: "stay-under",
      countries: [country],
      days: 60,
      crossedAt: "more-than",
      period: CALENDAR_YEAR,
      dayCounts: "any-time",
      alert: null,
      validFrom: null,
      validTo: null,
      note: "",
    }),
  },
};

export const PRESET_ORDER: RulePreset[] = ["tax", "schengen", "stay", "custom"];

export function makeRule(preset: RulePreset, country: CountryCode): Rule {
  return { id: newId(), ...PRESETS[preset].make(country) };
}

/** The aim a rule must keep, if its preset fixes it. */
export function fixedAim(rule: Pick<Rule, "preset">) {
  return PRESETS[rule.preset].fixedAim;
}
