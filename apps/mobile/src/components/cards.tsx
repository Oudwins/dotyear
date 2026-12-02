import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";

import type { CountryView, HabitView, ISODate, Snapshot } from "@dotyear/core";
import {
  addDays,
  countryName,
  countryShortName,
  deepen,
  formatFull,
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

import type { CellPaint } from "./heatmap";
import { c } from "~/lib/theme";
import { DateSheet } from "./date-sheet";
import { Heatmap, splitPaint } from "./heatmap";
import { WarnIcon } from "./icons";
import { Bar, Chip, Dot, Flag, SectionTitle, T } from "./ui";

const attention = new Set(["over", "warn", "behind"]);

function BigNumber({
  value,
  unit,
  color,
}: {
  value: number | null;
  unit: string;
  color: string;
}) {
  const [a, b] = unit.split(" ");
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6 }}>
      <T
        f="displayHeavy"
        size={46}
        color={color}
        style={{ lineHeight: 46, letterSpacing: -1.8, marginBottom: -6 }}
      >
        {value ?? "–"}
      </T>
      <T size={11.5} color={c.muted} style={{ lineHeight: 13 }}>
        {value === null ? "not\nyet" : `${a}\n${b}`}
      </T>
    </View>
  );
}

function HabitKey({ view }: { view: HabitView }) {
  if (view.habit.kind !== "avoid") return null;
  const item = (color: string, label: string) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      <View
        style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: color }}
      />
      <T size={11.5} color={c.muted}>
        {label}
      </T>
    </View>
  );
  return (
    <View style={{ flexDirection: "row", gap: 12, marginTop: 7 }}>
      {item(c.slip, "Logged")}
      {item(view.habit.color, "Current streak")}
    </View>
  );
}

export function useHabitPaint(view: HabitView, today: ISODate) {
  return useCallback(
    (date: ISODate): CellPaint => {
      const cell = habitCell(
        view.habit,
        view.logged,
        view.stats.last,
        date,
        today,
      );
      return cell === "on" ? view.habit.color : cell === "slip" ? c.slip : null;
    },
    [view, today],
  );
}

/** Home: a habit's year as a card. Tap the top for details, a square to log that day. */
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
  const router = useRouter();
  const { from, to } = yearBounds(year);
  const paint = useHabitPaint(view, today);
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 13,
        marginBottom: 9,
      }}
    >
      <Pressable
        disabled={!link}
        onPress={() =>
          router.push({
            pathname: "/habits/[id]",
            params: { id: view.habit.id },
          })
        }
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 8,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Dot color={view.habit.color} ring={view.habit.kind === "avoid"} />
            <T f="bodyBold" size={15.5}>
              {view.habit.name}
            </T>
          </View>
          <T
            size={12.5}
            f={view.stats.due ? "bodyBold" : "body"}
            color={view.stats.due ? c.warn : c.muted}
          >
            {view.stats.lastLine}
            {view.stats.due && view.habit.remindAfter !== null
              ? ` · every ${view.habit.remindAfter} days`
              : ""}
          </T>
        </View>
        <BigNumber
          value={view.stats.count}
          unit={view.stats.unit}
          color={deepen(view.habit.color)}
        />
      </Pressable>
      <Heatmap
        from={from}
        to={to}
        today={today}
        paint={paint}
        onPick={onPick}
      />
      <HabitKey view={view} />
    </View>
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
  const paint = useCallback(
    (date: ISODate) =>
      splitPaint(
        (snap.days.get(date)?.places ?? []).map(
          (p) => snap.countriesByCode.get(p)?.color ?? c.faint,
        ),
      ),
    [snap],
  );
  const inYear = snap.countries.filter((x) =>
    [...snap.days.values()].some(
      (d) => d.date.startsWith(String(year)) && d.places.includes(x.code),
    ),
  );
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingTop: 11,
        paddingBottom: 10,
        marginBottom: 8,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <T f="bodyBold" size={15.5}>
          Where you were
        </T>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            flexShrink: 1,
          }}
        >
          {now.codes[0] ? <Flag code={now.codes[0]} size={12} /> : null}
          <T
            size={12.5}
            color={c.muted}
            numberOfLines={1}
            style={{ flexShrink: 1 }}
          >
            {now.text}
          </T>
        </View>
      </View>
      <Heatmap
        from={from}
        to={to}
        today={today}
        paint={paint}
        onPick={onPick}
      />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: 10,
          rowGap: 4,
          marginTop: 8,
        }}
      >
        {inYear.map((x) => (
          <View
            key={x.code}
            style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                backgroundColor: x.color,
              }}
            />
            <T size={11.5} color={c.muted}>
              {countryShortName(x.code)}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Home: a country with the rule that most needs attention. */
export function CountryRow({
  view,
  year,
}: {
  view: CountryView;
  year: number;
}) {
  const router = useRouter();
  const s = view.primary;
  const warn = s ? attention.has(s.state) : false;
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/countries/[code]",
          params: { code: view.country.code },
        })
      }
      style={{
        backgroundColor: warn ? c.warnWash : c.surface,
        borderRadius: 18,
        borderWidth: warn ? 1.5 : 0,
        borderColor: c.warn,
        paddingHorizontal: 14,
        paddingTop: 7,
        paddingBottom: 6,
        marginBottom: 5,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Flag code={view.country.code} size={18} />
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
          <T f="bodyBold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {countryName(view.country.code)}
          </T>
          {s && !s.isLimit ? <Chip goal small /> : null}
        </View>
        <T size={14} color={c.muted}>
          <T f="display" size={19}>
            {s ? s.used : view.presence.inYear(year)}
          </T>
          {s ? ` of ${s.target}` : ` days in ${year}`}
        </T>
      </View>
      {s ? (
        <Bar
          thin
          value={s.used}
          max={s.target}
          color={warn ? c.warn : view.country.color}
        />
      ) : (
        <View style={{ height: 6 }} />
      )}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
          }}
        >
          {warn ? <WarnIcon color={c.warn} /> : null}
          <T
            size={12.5}
            f={warn ? "bodyBold" : "body"}
            color={warn ? c.warn : c.muted}
            numberOfLines={1}
          >
            {view.wording?.home ?? "No rules yet"}
          </T>
        </View>
        <T
          size={12.5}
          color={c.muted}
          numberOfLines={1}
          style={{ flexShrink: 1, textAlign: "right" }}
        >
          {view.wording?.summary ?? "Add one to count against"}
        </T>
      </View>
    </Pressable>
  );
}

function Card({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return (
    <View
      style={{
        backgroundColor: warn ? c.warnWash : c.surface,
        borderRadius: 18,
        borderWidth: warn ? 1.5 : 0,
        borderColor: c.warn,
        paddingHorizontal: 16,
        paddingVertical: 13,
      }}
    >
      {children}
    </View>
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
  const { status: s, forecast, isCounted } = evaluated;
  const [until, setUntil] = useState(() => addDays(today, 14));
  const [picking, setPicking] = useState(false);
  const f =
    s.isLimit &&
    s.inForce &&
    s.state !== "over" &&
    s.rule.period.kind !== "stay"
      ? forecast(until)
      : undefined;
  const warn = attention.has(s.state);
  const wording = ruleWording(s);
  const advice = s.isLimit ? stayAdvice(s, today) : reachAdvice(s);
  const p = s.rule.period;
  const window = p.kind === "rolling" ? s.window : null;
  const paint = useCallback(
    (d: ISODate) => (isCounted(d) ? country.color : null),
    [isCounted, country.color],
  );
  return (
    <View style={{ marginTop: 12 }}>
      <Card warn={warn}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <T f="bodyBold" size={15.5} style={{ flexShrink: 1 }}>
            {s.rule.name}
          </T>
          <Chip goal={!s.isLimit} />
        </View>
        <T size={13.5} color={c.muted}>
          {ruleDescription(s.rule)}
        </T>
        <View
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            gap: 7,
            marginTop: 8,
          }}
        >
          <T f="displayHeavy" size={34} style={{ letterSpacing: -1 }}>
            {s.used}
          </T>
          <T size={14} color={c.muted} style={{ flexShrink: 1 }}>
            {wording.of}
          </T>
        </View>
        <Bar
          value={s.used}
          max={s.target}
          color={warn ? c.warn : country.color}
          forecast={f?.count}
          goal={!s.isLimit}
        />
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <T
            size={12.5}
            f={warn ? "bodyBold" : "body"}
            color={warn ? c.warn : c.muted}
            style={{ flexShrink: 1 }}
          >
            {wording.left}
          </T>
          {f ? (
            <Pressable onPress={() => setPicking(true)} hitSlop={6}>
              <T size={12.5} color={c.accent} style={{ textAlign: "right" }}>
                {ruleAside(s, f)}
              </T>
            </Pressable>
          ) : (
            <T
              size={12.5}
              color={c.muted}
              style={{ textAlign: "right", flexShrink: 1 }}
            >
              {ruleAside(s)}
            </T>
          )}
        </View>
        {s.rule.note ? (
          <T
            size={13}
            color={c.muted}
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: c.line,
            }}
          >
            {s.rule.note}
          </T>
        ) : null}
      </Card>
      {window ? (
        <>
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingTop: 11,
              paddingBottom: 10,
              marginTop: 10,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <T f="bodyBold" size={15.5}>
                The last{" "}
                {p.kind === "rolling" && p.days === 365
                  ? "12 months"
                  : `${p.kind === "rolling" ? p.days : ""} days`}
              </T>
              <T
                size={12.5}
                color={c.muted}
                style={{ flexShrink: 1, textAlign: "right" }}
              >
                Each square is a day
              </T>
            </View>
            <Heatmap
              from={window.from}
              to={window.to}
              today={today}
              paint={paint}
            />
          </View>
          {s.dropOuts.length > 0 ? (
            <>
              <SectionTitle style={{ marginTop: 14 }}>
                When days drop out
              </SectionTitle>
              <View
                style={{
                  backgroundColor: c.surface,
                  borderRadius: 18,
                  overflow: "hidden",
                }}
              >
                {s.dropOuts.map((d, i) => (
                  <View
                    key={d.from}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      minHeight: 40,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderBottomWidth: i === s.dropOuts.length - 1 ? 0 : 1,
                      borderBottomColor: c.line,
                    }}
                  >
                    <T f="bodyBold" size={14.5} style={{ flex: 1 }}>
                      {d.count === 1
                        ? "1 day drops out"
                        : `${d.count} days drop out`}
                    </T>
                    <T size={13} color={c.muted}>
                      {d.from === d.to
                        ? formatFull(d.from)
                        : `${formatShort(d.from)} to ${formatFull(d.to)}`}
                    </T>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </>
      ) : null}
      {advice ? (
        <T
          size={13}
          color={c.muted}
          style={{ paddingHorizontal: 4, paddingVertical: 6 }}
        >
          {advice}
        </T>
      ) : null}
      {picking ? (
        <DateSheet
          open
          onClose={() => setPicking(false)}
          title="Stay until"
          value={until}
          min={today}
          onPick={setUntil}
        />
      ) : null}
    </View>
  );
}
