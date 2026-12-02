import type { ReactNode } from "react";
import { useState } from "react";

import type { Rule } from "@dotyear/core";
import {
  alertChoices,
  countriesFlags,
  countriesLabel,
  defaultAlert,
  fixedAim,
  MONTH_CHOICES,
  PERIOD_CHOICES,
  periodChoice,
  periodFor,
  PRESET_ORDER,
  PRESETS,
  ruleHelp,
  ruleProblems,
  startDaysIn,
  yearStartOf,
  yearStartPeriod,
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

const select = "max-w-[60%] bg-transparent text-right font-bold rounded-md";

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
  const start = yearStartOf(rule.period);
  const problems = ruleProblems(rule);
  const canSave = problems.length === 0;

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
          onChange={(aim) => set({ aim, alert: defaultAlert(aim) })}
        />
      )}
      <Field>
        <FieldRow label="Name" htmlFor="rule-name">
          <input
            id="rule-name"
            value={rule.name}
            onChange={(e) => set({ name: e.target.value })}
            className="min-w-0 flex-1 rounded-md bg-transparent text-right font-bold"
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
        {PERIOD_CHOICES.map((p) => (
          <button
            key={p.value}
            type="button"
            role="radio"
            aria-checked={choice === p.value}
            onClick={() => set({ period: periodFor(p.value) })}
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
                value={start.day}
                onChange={(e) =>
                  set({
                    period: yearStartPeriod(
                      start.month,
                      Number(e.target.value),
                    ),
                  })
                }
                className="rounded-md bg-transparent font-bold"
              >
                {Array.from({ length: startDaysIn(start.month) }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <select
                aria-label="Start month"
                value={start.month}
                onChange={(e) =>
                  set({
                    period: yearStartPeriod(Number(e.target.value), start.day),
                  })
                }
                className="rounded-md bg-transparent font-bold"
              >
                {MONTH_CHOICES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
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
            {countriesFlags(rule.countries, country).map((c) => (
              <Flag key={c} code={c} size={14} />
            ))}
            <span className="truncate">{countriesLabel(rule.countries)}</span>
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
                max={rule.validTo ?? undefined}
                onChange={(e) => set({ validFrom: e.target.value || null })}
                className="rounded-md bg-transparent text-right font-bold"
              />
            </FieldRow>
            <FieldRow label="Until" htmlFor="rule-to">
              <input
                id="rule-to"
                type="date"
                value={rule.validTo ?? ""}
                min={rule.validFrom ?? undefined}
                onChange={(e) => set({ validTo: e.target.value || null })}
                className="rounded-md bg-transparent text-right font-bold"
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
            {alertChoices(rule.aim).map((a) => (
              <option key={a.value ?? "off"} value={a.value ?? ""}>
                {a.label}
              </option>
            ))}
          </select>
        </FieldRow>
      </Field>
      {problems[0] && (
        <p className="text-warn px-1 pt-1.5 text-[13px] font-bold" role="alert">
          {problems[0]}
        </p>
      )}
      <p className="text-muted px-1 pt-1.5 text-[13px]">{ruleHelp(rule)}</p>
      <SectionTitle className="mt-3.5 mb-2">Note</SectionTitle>
      <textarea
        value={rule.note}
        onChange={(e) => set({ note: e.target.value })}
        placeholder="Anything this rule can't express, like extra conditions or where you checked it"
        rows={3}
        className="bg-surface placeholder:text-faint w-full rounded-[14px] rounded-md px-3.5 py-3 text-sm"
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
        desktop && "dim-in grid place-items-center bg-[rgba(17,32,38,.42)]",
      )}
    >
      <div
        className={cx(
          "no-scrollbar bg-app sheet-in overflow-y-auto overscroll-contain px-4 pb-8",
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
