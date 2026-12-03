import { useCallback, useMemo } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import type { ISODate } from "@dotyear/core";
import {
  applyLog,
  dateParts,
  dayLooks,
  deepen,
  habitFigures,
  habitLabels,
  snapshotViews,
} from "@dotyear/core";

import { DetailCalendar } from "~/components/detail";
import { LogSheet } from "~/components/log";
import { useDayPicking } from "~/components/picking";
import { NavRow, Screen } from "~/components/screen";
import { Dot, Empty, LinkText, Press, T } from "~/components/ui";
import { useSnapshot, useToday } from "~/lib/hooks";
import { store } from "~/lib/store";
import { c } from "~/lib/theme";

export default function HabitPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const snap = useSnapshot();
  const today = useToday();
  const router = useRouter();
  const habit = snap.habitsById.get(id);
  const view = useMemo(
    () =>
      habit ? (snapshotViews(snap, today).habits.get(habit.id) ?? null) : null,
    [habit, snap, today],
  );
  // Day colors are worked out once per data change and shared.
  const look = useMemo(() => dayLooks(snap), [snap]);
  // Includes planned days ahead of today, which the counts leave out.
  const has = useCallback(
    (d: ISODate) => !!snap.days.get(d)?.habits.includes(id),
    [snap, id],
  );
  const mode = useMemo(
    () => ({ kind: "hits" as const, color: habit?.color ?? c.accent, has }),
    [habit?.color, has],
  );
  const picking = useDayPicking(false);

  if (!snap.ready) return <Screen>{null}</Screen>;
  if (!habit || !view)
    return (
      <Screen>
        <NavRow back="Home" />
        <Empty
          title="This habit isn't here"
          action={
            <LinkText onPress={() => router.replace("/")}>Go to Home</LinkText>
          }
        >
          It may have been removed on another device.
        </Empty>
      </Screen>
    );

  const labels = habitLabels(habit);
  const { stats } = view;
  const toggleToday = () =>
    void store.saveDays(
      applyLog(snap.days, [today], {
        places: {},
        habits: { [habit.id]: !stats.doneToday },
      }),
    );

  return (
    <Screen
      overlay={
        <LogSheet
          selection={picking.selection}
          today={today}
          onClose={picking.clear}
        />
      }
      contentStyle={
        picking.selection.length ? { paddingBottom: 420 } : undefined
      }
    >
      <NavRow
        back="Home"
        action={
          <LinkText
            size={16}
            onPress={() =>
              router.push({ pathname: "/habits/[id]/edit", params: { id } })
            }
          >
            Edit
          </LinkText>
        }
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Dot color={habit.color} ring={habit.kind === "avoid"} size={14} />
        <T f="display" size={32} style={{ flexShrink: 1 }}>
          {habit.name}
        </T>
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 10,
          marginTop: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 10,
            flexShrink: 1,
          }}
        >
          <T
            f="displayHeavy"
            size={76}
            color={deepen(habit.color)}
            style={{ lineHeight: 76, letterSpacing: -3, marginBottom: -10 }}
          >
            {stats.count ?? "–"}
          </T>
          <View style={{ paddingBottom: 4, flexShrink: 1 }}>
            <T f="bodyBold" size={18}>
              {stats.count === null ? "not yet" : stats.unit}
            </T>
            <T size={13} color={c.muted}>
              {stats.lastLine}
            </T>
          </View>
        </View>
        <Press
          onPress={toggleToday}
          accessibilityRole="button"
          accessibilityState={{ selected: stats.doneToday }}
          style={{
            marginBottom: 6,
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 11,
            backgroundColor: stats.doneToday ? c.surface : c.accent,
            borderWidth: stats.doneToday ? 1 : 0,
            borderColor: c.line,
          }}
        >
          <T f="bodyBold" color={stats.doneToday ? c.ink : "#fff"}>
            {stats.doneToday ? `${labels.marked} ✓` : labels.mark}
          </T>
        </Press>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
        {habitFigures(habit, stats, dateParts(today).year).map((f) => (
          <View
            key={f.label}
            style={{
              flex: 1,
              backgroundColor: c.surface,
              borderRadius: 14,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          >
            <T f="display" size={22}>
              {f.value}
            </T>
            <T size={12} color={c.muted}>
              {f.label}
            </T>
          </View>
        ))}
      </View>
      <DetailCalendar
        today={today}
        look={look}
        mode={mode}
        single={mode}
        picking={picking}
      />
    </Screen>
  );
}
