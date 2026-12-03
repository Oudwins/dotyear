import { useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  SlideInDown,
  SlideOutDown,
} from "react-native-reanimated";
import { useRouter } from "expo-router";

import type { ISODate, LogChanges, Tri } from "@dotyear/core";
import {
  applyLog,
  countryName,
  countsForBoth,
  emptyChanges,
  itemState,
  midnightQuestion,
  nextState,
  partialCount,
  placesToCreate,
  selectionCounts,
  selectionTitle,
  sheetHabits,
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
  Press,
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
    <Press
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
    </Press>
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
  const habits = sheetHabits(snap.habits);
  const places = sheetPlaces(snap.countries, counts.places, changes);
  const ticked = places.filter(
    (p) =>
      itemState(counts.places.get(p) ?? 0, total, changes.places[p]) !== "off",
  );
  const midnight = midnightQuestion(
    snap.countries,
    snap.days,
    selection,
    changes,
  );
  const both = midnight.ask ? null : countsForBoth(ticked.length, total);
  // A place added here becomes a tracked country only when the days are saved.
  const pending = placesToCreate(changes, snap, today);
  const color = (code: string) =>
    snap.countriesByCode.get(code)?.color ??
    pending.find((p) => p.code === code)?.color ??
    c.faint;
  const title = selectionTitle(selection);

  const save = async () => {
    for (const country of pending) await store.saveCountry(country);
    await store.saveDays(applyLog(snap.days, selection, changes));
    setChanges(emptyChanges());
    onSaved();
  };
  const addPlace = (code: string) =>
    setChanges((ch) => ({ ...ch, places: { ...ch.places, [code]: true } }));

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
                  count={
                    partialCount(n, total, changes.places[code]) ?? undefined
                  }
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
        {both ? (
          <T
            size={14}
            color={c.muted}
            style={{ paddingHorizontal: 4, paddingTop: 6 }}
          >
            {both}
          </T>
        ) : null}
        {midnight.ask ? (
          <View style={{ marginTop: 12 }}>
            <T
              size={14}
              color={c.muted}
              style={{ paddingHorizontal: 4, paddingBottom: 6 }}
            >
              {midnight.prompt}
            </T>
            <Seg
              options={midnight.options.map((p) => ({
                value: p,
                label: countryName(p),
              }))}
              value={midnight.answer ?? ""}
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
            {habits.map((h, i) => {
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
                    partialCount(n, total, changes.habits[h.id]) ?? undefined
                  }
                  last={i === habits.length - 1}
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
      <Button
        style={{ marginTop: 12 }}
        disabled={midnight.missing}
        onPress={() => void save()}
      >
        {title.save}
      </Button>
      <CountryPicker
        open={adding}
        onClose={() => setAdding(false)}
        title="Add a place"
        exclude={places}
        onPick={addPlace}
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
    // Slides up when days are picked and back down when closed, on the UI
    // thread (and not at all with Reduce motion on).
    <Animated.View
      entering={SlideInDown.duration(240).easing(Easing.out(Easing.cubic))}
      exiting={SlideOutDown.duration(180).easing(Easing.in(Easing.cubic))}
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
      {/* Not keyed by the picked days: ticks stay while the pick changes. */}
      <LogChecklist selection={selection} today={today} onSaved={onClose} />
    </Animated.View>
  );
}

/** Share of the screen the log sheet takes; pages pad by this much so picked days stay visible. */
export const LOG_SHEET_SHARE = 0.5;
