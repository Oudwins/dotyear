import { useState } from "react";
import { Modal, Pressable, TextInput, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import type { ISODate, Period, Rule } from "@dotyear/core";
import {
  countryName,
  fixedAim,
  formatFull,
  isoDate,
  MONTHS,
  PRESET_ORDER,
  PRESETS,
  SCHENGEN,
  todayISO,
} from "@dotyear/core";

import { c, font } from "~/lib/theme";
import { CountryPicker } from "./country-picker";
import { DateSheet } from "./date-sheet";
import { EditRow } from "./screen";
import { OptionRow } from "./sheet";
import {
  Button,
  Chevron,
  Field,
  FieldRow,
  Flag,
  SectionTitle,
  Seg,
  Stepper,
  T,
} from "./ui";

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

/**
 * Edit one rule: presets, aim, days, when it's crossed, the period, which
 * countries count, how a day counts, dates in force and alerts.
 */
export function RuleEditor({
  initial,
  isNew,
  country,
  onCancel,
  onSave,
  onRemove,
}: {
  initial: Rule;
  isNew: boolean;
  country: string;
  onCancel: () => void;
  onSave: (rule: Rule) => void;
  onRemove?: () => void;
}) {
  const [rule, setRule] = useState(initial);
  const [pickingCountries, setPickingCountries] = useState(false);
  const [pickingDate, setPickingDate] = useState<"from" | "to" | null>(null);
  const set = (patch: Partial<Rule>) => setRule((r) => ({ ...r, ...patch }));
  const aimFixed = fixedAim(rule);
  const isLimit = rule.aim === "stay-under";
  const choice = periodChoice(rule.period);
  const [startMonth = 1, startDay = 1] =
    rule.period.kind === "year"
      ? rule.period.starts.split("-").map(Number)
      : [];
  const canSave = rule.name.trim().length > 0 && rule.countries.length > 0;
  const schengen =
    rule.countries.length === SCHENGEN.length &&
    SCHENGEN.every((x) => rule.countries.includes(x));

  const setPeriod = (p: PeriodChoice) =>
    set({
      period:
        p === "calendar"
          ? { kind: "year", starts: "01-01" }
          : p === "from-date"
            ? { kind: "year", starts: "04-06" }
            : p === "rolling"
              ? { kind: "rolling", days: 180 }
              : { kind: "stay" },
    });
  const dateLabel = (d: ISODate | null, none: string) =>
    d ? formatFull(d) : none;

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={onCancel}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: c.app }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <EditRow
            title={isNew ? "New rule" : "Edit rule"}
            onCancel={onCancel}
            onSave={() =>
              canSave && onSave({ ...rule, name: rule.name.trim() })
            }
            saveLabel={isNew ? "Add" : "Save"}
            canSave={canSave}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, marginVertical: 10 }}
          >
            {PRESET_ORDER.map((p) => {
              const on = rule.preset === p;
              return (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() =>
                    setRule({ ...PRESETS[p].make(country), id: rule.id })
                  }
                  style={{
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: on ? c.accent : c.line,
                    backgroundColor: on ? c.accent : c.surface,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                  }}
                >
                  <T
                    size={12.5}
                    f={on ? "bodyBold" : "body"}
                    color={on ? "#fff" : c.ink}
                  >
                    {PRESETS[p].label}
                  </T>
                </Pressable>
              );
            })}
          </ScrollView>
          {aimFixed ? (
            <T
              size={13}
              color={c.muted}
              style={{ paddingHorizontal: 4, paddingBottom: 10 }}
            >
              {PRESETS[rule.preset].label} is always a limit to stay under.
            </T>
          ) : (
            <Seg
              style={{ marginBottom: 10 }}
              options={[
                { value: "stay-under", label: "Stay under it" },
                { value: "reach", label: "Reach it" },
              ]}
              value={rule.aim}
              onChange={(aim) => set({ aim, alert: aim === "reach" ? 0 : 14 })}
            />
          )}
          <Field>
            <FieldRow label="Name">
              <TextInput
                accessibilityLabel="Name"
                value={rule.name}
                onChangeText={(name) => set({ name })}
                style={{
                  flex: 1,
                  textAlign: "right",
                  fontFamily: font.bodyBold,
                  fontSize: 15,
                  color: c.ink,
                  paddingVertical: 8,
                }}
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
            <OptionRow
              last
              label={isLimit ? "Crossed at" : "Reached at"}
              value={rule.crossedAt}
              options={[
                { value: "more-than", label: `More than ${rule.days}` },
                { value: "at-least", label: `${rule.days} or more` },
              ]}
              onChange={(crossedAt) => set({ crossedAt })}
            />
          </Field>

          <SectionTitle style={{ marginTop: 14, marginBottom: 8 }}>
            Counted over
          </SectionTitle>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
            accessibilityRole="radiogroup"
          >
            {PERIODS.map((p) => {
              const on = choice === p.value;
              return (
                <Pressable
                  key={p.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => setPeriod(p.value)}
                  style={{
                    width: "48.8%",
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: on ? c.accent : c.line,
                    backgroundColor: on ? c.accentWash : c.surface,
                    paddingVertical: 10,
                    alignItems: "center",
                  }}
                >
                  <T
                    size={13.5}
                    f={on ? "bodyBold" : "body"}
                    color={on ? c.accent : c.ink}
                  >
                    {p.label}
                  </T>
                </Pressable>
              );
            })}
          </View>
          {rule.period.kind === "rolling" ? (
            <Field style={{ marginTop: 8 }}>
              <FieldRow label="Window length (days)" last>
                <Stepper
                  label="window days"
                  value={rule.period.days}
                  onChange={(days) =>
                    set({ period: { kind: "rolling", days } })
                  }
                  max={3660}
                />
              </FieldRow>
            </Field>
          ) : null}
          {choice === "from-date" ? (
            <Field style={{ marginTop: 8 }}>
              <OptionRow
                label="Starts on day"
                value={startDay}
                options={Array.from(
                  { length: startMonth === 2 ? 28 : 31 },
                  (_, i) => ({ value: i + 1, label: String(i + 1) }),
                )}
                onChange={(d) =>
                  set({
                    period: {
                      kind: "year",
                      starts: isoDate(2001, startMonth, d).slice(5),
                    },
                  })
                }
              />
              <OptionRow
                last
                label="Of the month"
                value={startMonth}
                options={MONTHS.map((m, i) => ({ value: i + 1, label: m }))}
                onChange={(m) =>
                  set({
                    period: {
                      kind: "year",
                      starts: isoDate(2001, m, Math.min(startDay, 28)).slice(5),
                    },
                  })
                }
              />
            </Field>
          ) : null}

          <SectionTitle style={{ marginTop: 14, marginBottom: 8 }}>
            Counts days in
          </SectionTitle>
          <Field>
            <FieldRow label="Countries">
              <Pressable
                onPress={() => setPickingCountries(true)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  flexShrink: 1,
                }}
              >
                {[...rule.countries]
                  .sort((a, b) => Number(b === country) - Number(a === country))
                  .slice(0, 3)
                  .map((x) => (
                    <Flag key={x} code={x} size={14} />
                  ))}
                <T f="bodyBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {schengen
                    ? `${SCHENGEN.length} Schengen countries`
                    : rule.countries.length === 1
                      ? countryName(rule.countries[0] ?? "")
                      : `${rule.countries.length} countries`}
                </T>
                <Chevron />
              </Pressable>
            </FieldRow>
            <OptionRow
              last
              label="A day counts if"
              value={rule.dayCounts}
              options={[
                { value: "any-time", label: "I was there at all" },
                { value: "midnight", label: "I was there at midnight" },
              ]}
              onChange={(dayCounts) => set({ dayCounts })}
            />
          </Field>
          <Field style={{ marginTop: 8 }}>
            <FieldRow label="In force from">
              <Pressable
                onPress={() => setPickingDate("from")}
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <T f="bodyBold">{dateLabel(rule.validFrom, "Always")}</T>
                <Chevron />
              </Pressable>
            </FieldRow>
            <FieldRow label="Until">
              <Pressable
                onPress={() => setPickingDate("to")}
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <T f="bodyBold">{dateLabel(rule.validTo, "No end")}</T>
                <Chevron />
              </Pressable>
            </FieldRow>
            <OptionRow
              last
              label="Alert me"
              value={rule.alert}
              options={(isLimit ? LIMIT_ALERTS : GOAL_ALERTS).map((n) => ({
                value: n,
                label:
                  n === null
                    ? "Off"
                    : isLimit
                      ? `${n} days before`
                      : n === 0
                        ? "If I fall behind"
                        : `With ${n} days to spare`,
              }))}
              onChange={(alert) => set({ alert })}
            />
          </Field>
          <T
            size={13}
            color={c.muted}
            style={{ paddingHorizontal: 4, paddingTop: 6 }}
          >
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
              ? " Alerts for this goal need an end date."
              : ""}
          </T>
          <SectionTitle style={{ marginTop: 14, marginBottom: 8 }}>
            Note
          </SectionTitle>
          <TextInput
            value={rule.note}
            onChangeText={(note) => set({ note })}
            placeholder="Anything this rule can't express, like extra conditions or where you checked it"
            placeholderTextColor={c.faint}
            multiline
            style={{
              minHeight: 76,
              backgroundColor: c.surface,
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 12,
              fontFamily: font.body,
              fontSize: 14,
              color: c.ink,
              textAlignVertical: "top",
            }}
          />
          <T
            size={13}
            color={c.muted}
            style={{ paddingHorizontal: 4, paddingTop: 6 }}
          >
            Rules change and depend on your situation, so check them for
            yourself.
          </T>
          {onRemove ? (
            <Button kind="danger" onPress={onRemove} style={{ marginTop: 12 }}>
              Remove rule
            </Button>
          ) : null}
        </ScrollView>
      </SafeAreaView>
      {pickingCountries ? (
        <CountryPicker
          open
          onClose={() => setPickingCountries(false)}
          title="Countries"
          multi={{
            selected: rule.countries,
            onDone: (countries) => set({ countries }),
          }}
        />
      ) : null}
      {pickingDate ? (
        <DateSheet
          open
          onClose={() => setPickingDate(null)}
          title={pickingDate === "from" ? "In force from" : "In force until"}
          value={
            (pickingDate === "from" ? rule.validFrom : rule.validTo) ??
            todayISO()
          }
          onPick={(d) =>
            set(pickingDate === "from" ? { validFrom: d } : { validTo: d })
          }
          onClear={() =>
            set(
              pickingDate === "from" ? { validFrom: null } : { validTo: null },
            )
          }
        />
      ) : null}
    </Modal>
  );
}
