import { useMemo, useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useRouter } from "expo-router";

import type { ISODate, LogChanges, Tri } from "@dotyear/core";
import {
  applyLog,
  asksMidnight,
  countryName,
  emptyChanges,
  itemState,
  nextState,
  nextSwatch,
  selectionCounts,
  selectionTitle,
  sheetPlaces,
} from "@dotyear/core";

import { useSnapshot } from "~/lib/hooks";
import { store } from "~/lib/store";
import { c } from "~/lib/theme";
import { CountryPicker } from "./country-picker";
import { Grab, SheetHead } from "./sheet";
import {
  Button,
  Dot,
  Flag,
  LinkText,
  SectionTitle,
  Seg,
  T,
  TriBox,
} from "./ui";

function Row({
  state,
  color,
  lead,
  label,
  count,
  onPress,
  last,
}: {
  state: Tri;
  color: string;
  lead: React.ReactNode;
  label: string;
  count?: string;
  onPress: () => void;
  last: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{
        checked: state === "on" ? true : state === "mixed" ? "mixed" : false,
      }}
      accessibilityLabel={label}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        minHeight: 44,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.line,
      }}
    >
      <TriBox state={state} color={color} />
      {lead}
      <T f="bodyBold" style={{ flex: 1 }}>
        {label}
      </T>
      {count ? (
        <T size={12.5} color={c.muted}>
          {count}
        </T>
      ) : null}
    </Pressable>
  );
}

/**
 * Places and habits for the picked days, each ticked, unticked or mixed.
 * Saving writes the changes to every picked day.
 */
function LogChecklist({
  selection,
  today,
  onSaved,
}: {
  selection: ISODate[];
  today: ISODate;
  onSaved: () => void;
}) {
  const snap = useSnapshot();
  const router = useRouter();
  const [changes, setChanges] = useState<LogChanges>(emptyChanges);
  const [adding, setAdding] = useState(false);
  const counts = useMemo(
    () => selectionCounts(snap.days, selection),
    [snap.days, selection],
  );
  const total = selection.length;
  const places = sheetPlaces(snap.countries, counts.places, changes);
  const ticked = places.filter(
    (p) =>
      itemState(counts.places.get(p) ?? 0, total, changes.places[p]) !== "off",
  );
  const showMidnight = asksMidnight(snap.countries) && ticked.length > 1;
  const color = (code: string) =>
    snap.countriesByCode.get(code)?.color ?? c.accent;
  const title = selectionTitle(selection);
  const mixedCount = (n: number, changed: boolean | undefined) =>
    total > 1 && n > 0 && n < total && changed === undefined
      ? `${n} of ${total} days`
      : undefined;

  const save = async () => {
    await store.saveDays(applyLog(snap.days, selection, changes));
    setChanges(emptyChanges());
    onSaved();
  };
  const addPlace = async (code: string) => {
    if (!snap.countriesByCode.has(code))
      await store.saveCountry({
        code,
        color: nextSwatch(
          [...snap.habits, ...snap.countries].map((x) => x.color),
        ),
        rules: [],
        createdAt: today,
      });
    setChanges((ch) => ({ ...ch, places: { ...ch.places, [code]: true } }));
  };

  return (
    <>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <SectionTitle
          style={{ marginTop: 12, marginBottom: 8 }}
          action={
            <LinkText onPress={() => setAdding(true)}>Add a place</LinkText>
          }
        >
          Places
        </SectionTitle>
        {places.length > 0 ? (
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {places.map((code, i) => {
              const n = counts.places.get(code) ?? 0;
              const state = itemState(n, total, changes.places[code]);
              return (
                <Row
                  key={code}
                  state={state}
                  color={color(code)}
                  lead={<Flag code={code} size={17} />}
                  label={countryName(code)}
                  count={mixedCount(n, changes.places[code])}
                  last={i === places.length - 1}
                  onPress={() =>
                    setChanges((ch) => ({
                      ...ch,
                      places: { ...ch.places, [code]: nextState(state) },
                    }))
                  }
                />
              );
            })}
          </View>
        ) : (
          <T size={14} color={c.muted} style={{ paddingHorizontal: 4 }}>
            Add the country you were in, and it counts from then on.
          </T>
        )}
        {ticked.length === 2 && !showMidnight && total === 1 ? (
          <T
            size={14}
            color={c.muted}
            style={{ paddingHorizontal: 4, paddingTop: 6 }}
          >
            This day counts for both.
          </T>
        ) : null}
        {showMidnight ? (
          <View style={{ marginTop: 12 }}>
            <T
              size={14}
              color={c.muted}
              style={{ paddingHorizontal: 4, paddingBottom: 6 }}
            >
              Where were you at midnight? One of your rules counts that way.
            </T>
            <Seg
              options={ticked.map((p) => ({ value: p, label: countryName(p) }))}
              value={
                changes.midnight ??
                (total === 1
                  ? (snap.days.get(selection[0] ?? "")?.midnight ?? "")
                  : "")
              }
              onChange={(v) => setChanges((ch) => ({ ...ch, midnight: v }))}
            />
          </View>
        ) : null}
        <SectionTitle style={{ marginTop: 16, marginBottom: 8 }}>
          Habits
        </SectionTitle>
        {snap.habits.length > 0 ? (
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {snap.habits.map((h, i) => {
              const n = counts.habits.get(h.id) ?? 0;
              const state = itemState(n, total, changes.habits[h.id]);
              return (
                <Row
                  key={h.id}
                  state={state}
                  color={h.color}
                  lead={<Dot color={h.color} ring={h.kind === "avoid"} />}
                  label={h.name}
                  count={
                    total > 1 && n > 0 && changes.habits[h.id] === undefined
                      ? `${n} of ${total} days`
                      : undefined
                  }
                  last={i === snap.habits.length - 1}
                  onPress={() =>
                    setChanges((ch) => ({
                      ...ch,
                      habits: { ...ch.habits, [h.id]: nextState(state) },
                    }))
                  }
                />
              );
            })}
          </View>
        ) : (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              paddingHorizontal: 4,
            }}
          >
            <T size={14} color={c.muted}>
              No habits yet.{" "}
            </T>
            <LinkText onPress={() => router.push("/habits/new")}>
              Add a habit
            </LinkText>
            <T size={14} color={c.muted}>
              {" "}
              to log it here.
            </T>
          </View>
        )}
      </ScrollView>
      <Button style={{ marginTop: 12 }} onPress={() => void save()}>
        {title.save}
      </Button>
      <CountryPicker
        open={adding}
        onClose={() => setAdding(false)}
        title="Add a place"
        exclude={places}
        onPick={(code) => void addPlace(code)}
      />
    </>
  );
}

/** The log sheet sits low and leaves the picked days visible and tappable above. */
export function LogSheet({
  selection,
  today,
  onClose,
}: {
  selection: ISODate[];
  today: ISODate;
  onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  if (!selection.length) return null;
  const title = selectionTitle(selection);
  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: Math.min(560, height * LOG_SHEET_SHARE),
        backgroundColor: c.app,
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 14,
        elevation: 16,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 20,
      }}
    >
      <Grab />
      <SheetHead title={title.title} sub={title.sub} onClose={onClose} />
      <LogChecklist
        key={selection.join(",")}
        selection={selection}
        today={today}
        onSaved={onClose}
      />
    </View>
  );
}

/** Share of the screen the log sheet takes; pages pad by this much so picked days stay visible. */
export const LOG_SHEET_SHARE = 0.5;
