import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";

import type { CountryView, HabitView, ISODate, Snapshot } from "@dotyear/core";
import {
  addDays,
  countryName,
  countryShortName,
  deepen,
  formatFull,
  formatLong,
  formatShort,
  habitCell,
  reachAdvice,
  ruleAside,
  ruleDescription,
  ruleWording,
  stayAdvice,
  whereNowLine,
  yearBounds,
} from "@dotyear/core";

import { Heatmap, splitPaint } from "./heatmap";
import { WarnIcon } from "./icons";
import { Bar, Chip, cx, Dot, Flag, SectionTitle } from "./primitives";

function BigNumber({
  value,
  unit,
  color,
  large,
}: {
  value: number | null;
  unit: string;
  color: string;
  large?: boolean;
}) {
  const [a, b] = unit.split(" ");
  return (
    <div className="flex items-end gap-1.5 leading-[0.8]">
      <b
        className={cx(
          "display tabular font-[750] tracking-[-0.04em]",
          large ? "text-[52px]" : "text-[46px]",
        )}
        style={{ color }}
      >
        {value ?? "–"}
      </b>
      <span className="text-muted pb-px text-[11.5px] leading-[1.15]">
        {value === null ? "not yet" : a}
        <br />
        {value === null ? "" : b}
      </span>
    </div>
  );
}

function HabitKey({ view }: { view: HabitView }) {
  if (view.habit.kind !== "avoid") return null;
  return (
    <div className="text-muted mt-[7px] flex gap-3 text-[11.5px]">
      <span className="flex items-center gap-[5px]">
        <i className="bg-slip size-2 rounded-sm" />
        Logged
      </span>
      <span className="flex items-center gap-[5px]">
        <i
          className="size-2 rounded-sm"
          style={{ background: view.habit.color }}
        />
        Current streak
      </span>
    </div>
  );
}

function habitPaint(view: HabitView, today: ISODate) {
  return (date: ISODate) => {
    const c = habitCell(view.habit, view.logged, view.stats.last, date, today);
    return c === "on" ? view.habit.color : c === "slip" ? "var(--slip)" : null;
  };
}

function HabitName({ view }: { view: HabitView }) {
  return (
    <div className="flex items-center gap-[7px] text-[15.5px] font-bold">
      <Dot color={view.habit.color} ring={view.habit.kind === "avoid"} />
      {view.habit.name}
    </div>
  );
}

function LastLine({ view }: { view: HabitView }) {
  return (
    <div
      className={cx(
        "text-[12.5px]",
        view.stats.due ? "text-warn font-bold" : "text-muted",
      )}
    >
      {view.stats.lastLine}
      {view.stats.due &&
        view.habit.remindAfter !== null &&
        ` · every ${view.habit.remindAfter} days`}
    </div>
  );
}

/** Phone Home: a habit's year as a card. */
export function HabitCard({
  view,
  year,
  today,
  onPick,
  link = true,
}: {
  view: HabitView;
  year: number;
  today: ISODate;
  onPick?: (d: ISODate) => void;
  link?: boolean;
}) {
  const { from, to } = yearBounds(year);
  const top = (
    <>
      <div>
        <HabitName view={view} />
        <LastLine view={view} />
      </div>
      <BigNumber
        value={view.stats.count}
        unit={view.stats.unit}
        color={deepen(view.habit.color)}
      />
    </>
  );
  return (
    <div className="bg-surface mb-[9px] rounded-[18px] px-3.5 pt-3 pb-[13px]">
      {link ? (
        <Link
          to="/habits/$id"
          params={{ id: view.habit.id }}
          className="mb-2 flex items-end justify-between gap-2.5"
        >
          {top}
        </Link>
      ) : (
        <div className="mb-2 flex items-end justify-between gap-2.5">{top}</div>
      )}
      <Heatmap
        from={from}
        to={to}
        today={today}
        paint={habitPaint(view, today)}
        onPick={onPick}
      />
      <HabitKey view={view} />
    </div>
  );
}

/** Desktop Home: the same card as a wide row, with hover. */
export function HabitRow({
  view,
  year,
  today,
  onPick,
}: {
  view: HabitView;
  year: number;
  today: ISODate;
  onPick?: (d: ISODate) => void;
}) {
  const { from, to } = yearBounds(year);
  return (
    <div className="bg-surface grid grid-cols-[200px_1fr] items-end gap-6 rounded-2xl px-[18px] pt-3 pb-3.5">
      <Link to="/habits/$id" params={{ id: view.habit.id }} className="block">
        <HabitName view={view} />
        <div className="mb-2.5">
          <LastLine view={view} />
        </div>
        <BigNumber
          value={view.stats.count}
          unit={view.stats.unit}
          color={deepen(view.habit.color)}
          large
        />
        <HabitKey view={view} />
      </Link>
      <Heatmap
        large
        from={from}
        to={to}
        today={today}
        paint={habitPaint(view, today)}
        onPick={onPick}
        tooltip={(d) => (
          <>
            <b className="mb-1 block text-[13.5px]">{formatLong(d)}</b>
            {view.logged.has(d)
              ? view.habit.kind === "do"
                ? "Done"
                : "Logged"
              : view.habit.kind === "do"
                ? "Not done"
                : "Without it"}
          </>
        )}
      />
    </div>
  );
}

function wherePaint(snap: Snapshot) {
  return (date: ISODate) =>
    splitPaint(
      (snap.days.get(date)?.places ?? []).map(
        (c) => snap.countriesByCode.get(c)?.color ?? "var(--faint)",
      ),
    );
}

function whereTooltip(snap: Snapshot) {
  return (date: ISODate) => {
    const places = snap.days.get(date)?.places ?? [];
    return (
      <>
        <b className="mb-1 block text-[13.5px]">{formatLong(date)}</b>
        {places.length === 0
          ? "Nothing logged"
          : places.length > 1
            ? "Counts for both places"
            : null}
        {places.map((c) => (
          <div key={c} className="mt-[3px] flex items-center gap-[7px]">
            <Flag code={c} size={13} />
            {countryName(c)}
          </div>
        ))}
      </>
    );
  };
}

function CountryKey({ snap, year }: { snap: Snapshot; year: number }) {
  const inYear = snap.countries.filter((c) =>
    [...snap.days.values()].some(
      (d) => d.date.startsWith(String(year)) && d.places.includes(c.code),
    ),
  );
  return (
    <div className="text-muted mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px]">
      {inYear.map((c) => (
        <span key={c.code} className="flex items-center gap-[5px]">
          <i className="size-2 rounded-sm" style={{ background: c.color }} />
          {countryShortName(c.code)}
        </span>
      ))}
    </div>
  );
}

/** "Where you were": every day of the year colored by place. */
export function WhereCard({
  snap,
  year,
  today,
  onPick,
}: {
  snap: Snapshot;
  year: number;
  today: ISODate;
  onPick?: (d: ISODate) => void;
}) {
  const { from, to } = yearBounds(year);
  const now = whereNowLine(snap.days, today);
  return (
    <div className="bg-surface mb-2 rounded-[18px] px-3.5 pt-[11px] pb-2.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <b className="text-[15.5px]">Where you were</b>
        <span className="text-muted flex min-w-0 items-center gap-1.5 text-[12.5px]">
          {now.codes[0] && <Flag code={now.codes[0]} size={13} />}
          <span className="truncate">{now.text}</span>
        </span>
      </div>
      <Heatmap
        from={from}
        to={to}
        today={today}
        paint={wherePaint(snap)}
        onPick={onPick}
      />
      <CountryKey snap={snap} year={year} />
    </div>
  );
}

export function WhereRow({
  snap,
  year,
  today,
  onPick,
}: {
  snap: Snapshot;
  year: number;
  today: ISODate;
  onPick?: (d: ISODate) => void;
}) {
  const { from, to } = yearBounds(year);
  const now = whereNowLine(snap.days, today);
  return (
    <div className="bg-surface grid grid-cols-[200px_1fr] items-end gap-6 rounded-2xl px-[18px] pt-3 pb-3.5">
      <div>
        <div className="mb-0.5 flex items-center gap-2 text-[15.5px] font-bold">
          {now.codes[0] && <Flag code={now.codes[0]} size={14} />}
          Where you were
        </div>
        <div className="text-muted mb-2.5 text-[12.5px]">{now.text}</div>
        <CountryKey snap={snap} year={year} />
      </div>
      <Heatmap
        large
        from={from}
        to={to}
        today={today}
        paint={wherePaint(snap)}
        onPick={onPick}
        tooltip={whereTooltip(snap)}
      />
    </div>
  );
}

const attentionStates = new Set(["over", "warn", "behind"]);

/** Home: a country with its main rule. */
export function CountryRow({
  view,
  year,
}: {
  view: CountryView;
  year: number;
}) {
  const s = view.primary;
  const warn = s ? attentionStates.has(s.state) : false;
  const color = warn ? "var(--warn)" : view.country.color;
  return (
    <Link
      to="/countries/$code"
      params={{ code: view.country.code }}
      className={cx(
        "mb-[5px] block rounded-[18px] px-3.5 pt-[7px] pb-1.5",
        warn
          ? "bg-warn-wash shadow-[inset_0_0_0_1.5px_var(--warn)]"
          : "bg-surface",
      )}
    >
      <div className="flex items-center gap-2.5">
        <Flag code={view.country.code} size={18} />
        <span className="flex-1 text-[15px] font-bold">
          {countryName(view.country.code)}
          {s && !s.isLimit && <Chip goal small />}
        </span>
        <span className="text-muted tabular text-sm">
          {s ? (
            <>
              <b className="display text-ink text-[19px]">{s.used}</b> of{" "}
              {s.target}
            </>
          ) : (
            <>
              <b className="display text-ink text-[19px]">
                {view.presence.inYear(year)}
              </b>{" "}
              days in {year}
            </>
          )}
        </span>
      </div>
      {s ? (
        <Bar thin value={s.used} max={s.target} color={color} />
      ) : (
        <div className="h-1.5" />
      )}
      <div className="text-muted flex justify-between gap-2 text-[12.5px]">
        <span
          className={cx(
            "flex items-center gap-[5px]",
            warn && "text-warn font-bold",
          )}
        >
          {warn && <WarnIcon className="size-[15px]" />}
          {view.wording?.home ?? "No rules yet"}
        </span>
        <span className="text-right">
          {view.wording?.summary ?? "Add one to count against"}
        </span>
      </div>
    </Link>
  );
}

/** Sidebar: a country with a slim bar. */
export function SideCountry({ view }: { view: CountryView }) {
  const s = view.primary;
  const warn = s ? attentionStates.has(s.state) : false;
  return (
    <Link
      to="/countries/$code"
      params={{ code: view.country.code }}
      className="block rounded-[10px] px-2 py-[7px] hover:bg-white/60 [&.active]:bg-white"
    >
      <div className="flex items-center gap-2 text-sm">
        <Flag code={view.country.code} size={14} />
        <span className="flex-1 truncate">
          {countryName(view.country.code)}
        </span>
        <span
          className={cx(
            "tabular text-[12.5px]",
            warn ? "text-warn font-bold" : "text-muted",
          )}
        >
          {s
            ? `${s.used}/${s.target}`
            : `${view.presence.inYear(new Date().getFullYear())} days`}
        </span>
      </div>
      {s && (
        <div className="bg-line mt-1.5 h-[5px] overflow-hidden rounded-full">
          <i
            className="block h-full rounded-full"
            style={{
              width: `${Math.min(100, (s.used / Math.max(1, s.target)) * 100)}%`,
              background: warn ? "var(--warn)" : view.country.color,
            }}
          />
        </div>
      )}
    </Link>
  );
}

/** A rule on the country page: what's counted, where it stands, and what's next. */
export function RuleCard({
  evaluated,
  country,
  today,
}: {
  evaluated: CountryView["evaluated"][number];
  country: CountryView["country"];
  today: ISODate;
}) {
  const { status: s, forecast } = evaluated;
  const [until, setUntil] = useState(() => addDays(today, 14));
  const dateInput = useRef<HTMLInputElement>(null);
  const f =
    s.isLimit &&
    s.inForce &&
    s.state !== "over" &&
    s.rule.period.kind !== "stay"
      ? forecast(until)
      : undefined;
  const warn = attentionStates.has(s.state);
  const color = warn ? "var(--warn)" : country.color;
  const wording = ruleWording(s);
  const advice = s.isLimit ? stayAdvice(s, today) : reachAdvice(s);
  const window = s.rule.period.kind === "rolling" ? s.window : null;
  return (
    <div className="mt-3">
      <div
        className={cx(
          "rounded-[18px] px-4 py-[13px]",
          warn
            ? "bg-warn-wash shadow-[inset_0_0_0_1.5px_var(--warn)]"
            : "bg-surface",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <b className="text-[15.5px]">{s.rule.name}</b>
          <Chip goal={!s.isLimit} />
        </div>
        <div className="text-muted mt-px text-[13.5px]">
          {ruleDescription(s.rule)}
        </div>
        <div className="mt-2 flex items-baseline gap-[7px]">
          <b className="display text-[34px] leading-none font-[750] tracking-[-0.03em]">
            {s.used}
          </b>
          <span className="text-muted text-sm">{wording.of}</span>
        </div>
        <Bar
          value={s.used}
          max={s.target}
          color={color}
          forecast={f?.count}
          goal={!s.isLimit}
        />
        <div className="text-muted flex justify-between gap-2 text-[12.5px]">
          <span className={cx(warn && "text-warn font-bold")}>
            {wording.left}
          </span>
          {f ? (
            <button
              type="button"
              className="text-accent text-right"
              onClick={() => dateInput.current?.showPicker()}
            >
              {ruleAside(s, f)}
              <input
                ref={dateInput}
                type="date"
                aria-label="Stay until"
                className="sr-only"
                min={today}
                value={until}
                onChange={(e) => e.target.value && setUntil(e.target.value)}
              />
            </button>
          ) : (
            <span className="text-right">{ruleAside(s)}</span>
          )}
        </div>
        {s.rule.note && (
          <p className="border-line text-muted mt-2 border-t pt-2 text-[13px]">
            {s.rule.note}
          </p>
        )}
      </div>
      {window && (
        <>
          <div className="bg-surface mt-2.5 rounded-[18px] px-3.5 pt-[11px] pb-2.5">
            <div className="mb-2 flex items-center justify-between">
              <b className="text-[15.5px]">
                The last{" "}
                {s.rule.period.kind === "rolling" && s.rule.period.days === 365
                  ? "12 months"
                  : `${s.rule.period.kind === "rolling" ? s.rule.period.days : ""} days`}
              </b>
              <span className="text-muted text-[12.5px]">
                Each square is a day
              </span>
            </div>
            <Heatmap
              from={window.from}
              to={window.to}
              today={today}
              paint={(d) => (evaluated.isCounted(d) ? country.color : null)}
            />
          </div>
          {s.dropOuts.length > 0 && (
            <>
              <SectionTitle className="mt-3.5">When days drop out</SectionTitle>
              <div className="bg-surface overflow-hidden rounded-[18px]">
                {s.dropOuts.map((d) => (
                  <div
                    key={d.from}
                    className="border-line flex min-h-10 items-center gap-3 border-b px-3.5 py-2 last:border-b-0"
                  >
                    <span className="flex-1 text-[14.5px] font-bold">
                      {d.count === 1
                        ? "1 day drops out"
                        : `${d.count} days drop out`}
                    </span>
                    <span className="text-muted text-[13px]">
                      {d.from === d.to
                        ? formatFull(d.from)
                        : `${formatShort(d.from)} to ${formatFull(d.to)}`}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {advice && <p className="text-muted px-1 py-1.5 text-[13px]">{advice}</p>}
    </div>
  );
}
