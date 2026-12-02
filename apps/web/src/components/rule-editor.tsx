import type { ReactNode } from "react";
import { useState } from "react";

import type { Period, Rule } from "@dotyear/core";
import {
  countryName,
  fixedAim,
  isoDate,
  MONTHS,
  PRESET_ORDER,
  PRESETS,
  SCHENGEN,
} from "@dotyear/core";

import { useIsDesktop } from "~/lib/hooks";
import { CountryPicker } from "./country-picker";
import {
  Button,
  cx,
  Field,
  FieldRow,
  Flag,
  SectionTitle,
  Seg,
  Stepper,
} from "./primitives";
import { EditRow } from "./shell";

const PERIODS = [
  { value: "calendar", label: "Calendar year" },
  { value: "from-date", label: "Year from a date" },
  { value: "rolling", label: "Rolling window" },
  { value: "stay", label: "Each stay" },
] as const;
type PeriodChoice = (typeof PERIODS)[number]["value"];

function periodChoice(p: Period): PeriodChoice {
  if (p.kind === "year") return p.starts === "01-01" ? "calendar" : "from-date";
  return p.kind;
}

const LIMIT_ALERTS = [null, 3, 5, 7, 10, 14, 30];
const GOAL_ALERTS = [null, 0, 14, 30];

const select = "max-w-[60%] bg-transparent text-right font-bold outline-none";

/**
 * Edit one rule: presets, aim, days, when it's crossed, the period, which
 * countries count, how a day counts, dates in force and alerts.
 */
export function RuleEditor({
  initial,
  isNew,
  country,
  today,
  onCancel,
  onSave,
  onRemove,
}: {
  initial: Rule;
  isNew: boolean;
  country: string;
  today: string;
  onCancel: () => void;
  onSave: (rule: Rule) => void;
  onRemove?: () => void;
}) {
  const desktop = useIsDesktop();
  const [rule, setRule] = useState(initial);
  const [pickingCountries, setPickingCountries] = useState(false);
  const set = (patch: Partial<Rule>) => setRule((r) => ({ ...r, ...patch }));
  const aimFixed = fixedAim(rule);
  const isLimit = rule.aim === "stay-under";
  const choice = periodChoice(rule.period);
  const [startMonth = 1, startDay = 1] =
    rule.period.kind === "year"
      ? rule.period.starts.split("-").map(Number)
      : [];
  const canSave = rule.name.trim().length > 0 && rule.countries.length > 0;
  const schengenGroup =
    rule.countries.length === SCHENGEN.length &&
    SCHENGEN.every((c) => rule.countries.includes(c));

  const setPeriod = (c: PeriodChoice) => {
    const period: Period =
      c === "calendar"
        ? { kind: "year", starts: "01-01" }
        : c === "from-date"
          ? { kind: "year", starts: "04-06" }
          : c === "rolling"
            ? { kind: "rolling", days: 180 }
            : { kind: "stay" };
    set({ period });
  };

  const body: ReactNode = (
    <>
      <EditRow
        title={isNew ? "New rule" : "Edit rule"}
        onCancel={onCancel}
        onSave={() => canSave && onSave({ ...rule, name: rule.name.trim() })}
        saveLabel={isNew ? "Add" : "Save"}
        canSave={canSave}
      />
      <div className="no-scrollbar my-2.5 flex gap-1.5 overflow-x-auto">
        {PRESET_ORDER.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={rule.preset === p}
            onClick={() =>
              setRule({ ...PRESETS[p].make(country), id: rule.id })
            }
            className={cx(
              "flex-none rounded-full border px-2.5 py-1.5 text-[12.5px] whitespace-nowrap",
              rule.preset === p
                ? "border-accent bg-accent font-bold text-white"
                : "border-line bg-surface",
            )}
          >
            {PRESETS[p].label}
          </button>
        ))}
      </div>
      {aimFixed ? (
        <p className="text-muted px-1 pb-2.5 text-[13px]">
          {PRESETS[rule.preset].label} is always a limit to stay under.
        </p>
      ) : (
        <Seg
          className="mb-2.5"
          options={[
            { value: "stay-under", label: "Stay under it" },
            { value: "reach", label: "Reach it" },
          ]}
          value={rule.aim}
          onChange={(aim) => set({ aim, alert: aim === "reach" ? 0 : 14 })}
        />
      )}
      <Field>
        <FieldRow label="Name" htmlFor="rule-name">
          <input
            id="rule-name"
            value={rule.name}
            onChange={(e) => set({ name: e.target.value })}
            className="min-w-0 flex-1 bg-transparent text-right font-bold outline-none"
          />
        </FieldRow>
        <FieldRow label="Days">
          <Stepper
            label="days"
            value={rule.days}
            onChange={(days) => set({ days })}
            max={3660}
          />
        </FieldRow>
        <FieldRow
          label={isLimit ? "Crossed at" : "Reached at"}
          htmlFor="rule-crossed"
        >
          <select
            id="rule-crossed"
            value={rule.crossedAt}
            onChange={(e) =>
              set({ crossedAt: e.target.value as Rule["crossedAt"] })
            }
            className={select}
          >
            <option value="more-than">More than {rule.days}</option>
            <option value="at-least">{rule.days} or more</option>
          </select>
        </FieldRow>
      </Field>

      <SectionTitle className="mt-3.5 mb-2">Counted over</SectionTitle>
      <div
        className="grid grid-cols-2 gap-1.5"
        role="radiogroup"
        aria-label="Counted over"
      >
        {PERIODS.map((p) => (
          <button
            key={p.value}
            type="button"
            role="radio"
            aria-checked={choice === p.value}
            onClick={() => setPeriod(p.value)}
            className={cx(
              "rounded-[12px] border-[1.5px] px-1.5 py-2.5 text-center text-[13.5px]",
              choice === p.value
                ? "border-accent bg-accent-wash text-accent font-bold"
                : "border-line bg-surface",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {rule.period.kind === "rolling" && (
        <Field className="mt-2">
          <FieldRow label="Window length (days)">
            <Stepper
              label="window days"
              value={rule.period.days}
              onChange={(days) => set({ period: { kind: "rolling", days } })}
              max={3660}
            />
          </FieldRow>
        </Field>
      )}
      {choice === "from-date" && (
        <Field className="mt-2">
          <FieldRow label="Year starts on">
            <span className="flex gap-2">
              <select
                aria-label="Start day"
                value={startDay}
                onChange={(e) =>
                  set({
                    period: {
                      kind: "year",
                      starts: isoDate(
                        2001,
                        startMonth,
                        Number(e.target.value),
                      ).slice(5),
                    },
                  })
                }
                className="bg-transparent font-bold outline-none"
              >
                {Array.from({ length: startMonth === 2 ? 28 : 31 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <select
                aria-label="Start month"
                value={startMonth}
                onChange={(e) =>
                  set({
                    period: {
                      kind: "year",
                      starts: isoDate(
                        2001,
                        Number(e.target.value),
                        Math.min(startDay, 28),
                      ).slice(5),
                    },
                  })
                }
                className="bg-transparent font-bold outline-none"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </span>
          </FieldRow>
        </Field>
      )}

      <SectionTitle className="mt-3.5 mb-2">Counts days in</SectionTitle>
      <Field>
        <FieldRow label="Countries">
          <button
            type="button"
            onClick={() => setPickingCountries(true)}
            className="flex min-w-0 items-center gap-1.5 font-bold"
          >
            {rule.countries.slice(0, 3).map((c) => (
              <Flag key={c} code={c} size={14} />
            ))}
            <span className="truncate">
              {schengenGroup
                ? `${SCHENGEN.length} Schengen countries`
                : rule.countries.length === 1
                  ? countryName(rule.countries[0] ?? "")
                  : `${rule.countries.length} countries`}
            </span>
            <span className="border-chevron ml-1.5 size-[7px] flex-none rotate-45 border-t-2 border-r-2" />
          </button>
        </FieldRow>
        <FieldRow label="A day counts if" htmlFor="rule-daycounts">
          <select
            id="rule-daycounts"
            value={rule.dayCounts}
            onChange={(e) =>
              set({ dayCounts: e.target.value as Rule["dayCounts"] })
            }
            className={select}
          >
            <option value="any-time">I was there at all</option>
            <option value="midnight">I was there at midnight</option>
          </select>
        </FieldRow>
      </Field>
      <Field className="mt-2">
        <FieldRow label="In force" htmlFor="rule-inforce">
          <select
            id="rule-inforce"
            value={rule.validFrom || rule.validTo ? "dates" : "always"}
            onChange={(e) =>
              e.target.value === "always"
                ? set({ validFrom: null, validTo: null })
                : set({ validFrom: today })
            }
            className={select}
          >
            <option value="always">Always</option>
            <option value="dates">Between dates</option>
          </select>
        </FieldRow>
        {(rule.validFrom ?? rule.validTo) !== null && (
          <>
            <FieldRow label="From" htmlFor="rule-from">
              <input
                id="rule-from"
                type="date"
                value={rule.validFrom ?? ""}
                onChange={(e) => set({ validFrom: e.target.value || null })}
                className="bg-transparent text-right font-bold outline-none"
              />
            </FieldRow>
            <FieldRow label="Until" htmlFor="rule-to">
              <input
                id="rule-to"
                type="date"
                value={rule.validTo ?? ""}
                min={rule.validFrom ?? undefined}
                onChange={(e) => set({ validTo: e.target.value || null })}
                className="bg-transparent text-right font-bold outline-none"
              />
            </FieldRow>
          </>
        )}
        <FieldRow label="Alert me" htmlFor="rule-alert">
          <select
            id="rule-alert"
            value={rule.alert ?? ""}
            onChange={(e) =>
              set({
                alert: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            className={select}
          >
            {(isLimit ? LIMIT_ALERTS : GOAL_ALERTS).map((n) => (
              <option key={n ?? "off"} value={n ?? ""}>
                {n === null
                  ? "Off"
                  : isLimit
                    ? `${n} days before`
                    : n === 0
                      ? "If I fall behind"
                      : `With ${n} days to spare`}
              </option>
            ))}
          </select>
        </FieldRow>
      </Field>
      <p className="text-muted px-1 pt-1.5 text-[13px]">
        {rule.countries.length > 1
          ? "A day in any of these countries counts once, even if you were in two of them that day. "
          : ""}
        {rule.dayCounts === "any-time"
          ? "Arrival and departure days both count."
          : "A day counts where you were at the end of it. The log asks when a day has two places."}
        {!isLimit &&
        rule.period.kind !== "year" &&
        rule.alert !== null &&
        !rule.validTo
          ? " Alerts for this goal need an end date under In force."
          : ""}
      </p>
      <SectionTitle className="mt-3.5 mb-2">Note</SectionTitle>
      <textarea
        value={rule.note}
        onChange={(e) => set({ note: e.target.value })}
        placeholder="Anything this rule can't express, like extra conditions or where you checked it"
        rows={3}
        className="bg-surface placeholder:text-faint w-full rounded-[14px] px-3.5 py-3 text-sm outline-none"
      />
      <p className="text-muted px-1 pt-1.5 text-[13px]">
        Rules change and depend on your situation, so check them for yourself.
      </p>
      {onRemove && (
        <Button kind="danger" onClick={onRemove} className="mt-3">
          Remove rule
        </Button>
      )}
      {pickingCountries && (
        <CountryPicker
          open
          onClose={() => setPickingCountries(false)}
          title="Countries"
          multi={{
            selected: rule.countries,
            onDone: (countries) => set({ countries }),
          }}
        />
      )}
    </>
  );

  return (
    <div
      className={cx(
        "fixed inset-0 z-40",
        desktop && "grid place-items-center bg-[rgba(17,32,38,.42)]",
      )}
    >
      <div
        className={cx(
          "no-scrollbar bg-app overflow-y-auto px-4 pb-8",
          desktop
            ? "max-h-[90vh] w-[560px] rounded-[22px] pt-3 shadow-2xl"
            : "h-full pt-[max(12px,env(safe-area-inset-top))]",
        )}
      >
        {body}
      </div>
    </div>
  );
}
