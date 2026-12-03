import { useCallback, useMemo } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import type { ISODate } from "@dotyear/core";
import {
  countryName,
  dayLooks,
  presenceLine,
  snapshotViews,
  tint,
} from "@dotyear/core";

import { RuleCard } from "~/components/cards";
import { DetailCalendar } from "~/components/detail";
import { LogSheet } from "~/components/log";
import { useDayPicking } from "~/components/picking";
import { NavRow, Screen } from "~/components/screen";
import { Empty, Flag, LinkText, SmallButton, T } from "~/components/ui";
import { useSnapshot, useToday } from "~/lib/hooks";
import { c } from "~/lib/theme";

export default function CountryPage() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const snap = useSnapshot();
  const today = useToday();
  const router = useRouter();
  const country = snap.countriesByCode.get(code);
  const view = useMemo(
    () =>
      country
        ? (snapshotViews(snap, today).countries.get(country.code) ?? null)
        : null,
    [country, snap, today],
  );
  // Day colors are worked out once per data change and shared.
  const look = useMemo(() => dayLooks(snap), [snap]);
  // Includes planned days ahead of today, which the counts leave out.
  const has = useCallback(
    (d: ISODate) => !!snap.days.get(d)?.places.includes(code),
    [snap, code],
  );
  const light = tint(country?.color ?? c.accent);
  const mode = useMemo(
    () => ({ kind: "country" as const, tint: light, has }),
    [light, has],
  );
  const single = useMemo(
    () => ({ kind: "country" as const, color: light, has }),
    [light, has],
  );
  const picking = useDayPicking(false);
  const edit = () =>
    router.push({ pathname: "/countries/[code]/edit", params: { code } });

  if (!snap.ready) return <Screen>{null}</Screen>;
  if (!country || !view)
    return (
      <Screen>
        <NavRow back="Home" />
        <Empty
          title={`${countryName(code)} isn't tracked`}
          action={<LinkText onPress={edit}>Add it</LinkText>}
        >
          It may have been removed on another device.
        </Empty>
      </Screen>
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
          <LinkText size={16} onPress={edit}>
            Edit
          </LinkText>
        }
      />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Flag code={code} size={30} />
        <T f="display" size={32} style={{ flexShrink: 1 }}>
          {countryName(code)}
        </T>
      </View>
      <T size={14} color={c.muted}>
        {presenceLine(view.presence, today)}
      </T>
      {view.evaluated.map((e) => (
        <RuleCard
          key={e.status.rule.id}
          evaluated={e}
          country={country}
          today={today}
        />
      ))}
      {view.evaluated.length === 0 ? (
        <View style={{ marginTop: 12 }}>
          <Empty
            title="No rules yet"
            action={<SmallButton onPress={edit}>Add a rule</SmallButton>}
          >
            Add a limit to stay under, like tax residency or a visa, or a goal
            to reach.
          </Empty>
        </View>
      ) : null}
      <DetailCalendar
        today={today}
        look={look}
        mode={mode}
        single={single}
        picking={picking}
      />
    </Screen>
  );
}
