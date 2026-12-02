import { useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { useRouter } from "expo-router";

import type { ISODate } from "@dotyear/core";
import { countryView, dateParts, habitView } from "@dotyear/core";

import { CountryRow, HabitCard, WhereCard } from "~/components/cards";
import { LOG_SHEET_SHARE, LogSheet } from "~/components/log";
import { Screen } from "~/components/screen";
import { YearButton, YearPicker } from "~/components/sheets";
import { Empty, LinkText, Seg, SmallButton, T } from "~/components/ui";
import { useSnapshot, useToday } from "~/lib/hooks";
import { c } from "~/lib/theme";

type Tab = "habits" | "countries";

export default function Home() {
  const snap = useSnapshot();
  const today = useToday();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const currentYear = dateParts(today).year;
  const [year, setYear] = useState(currentYear);
  const [tab, setTab] = useState<Tab>("habits");
  const [picking, setPicking] = useState(false);
  const [logging, setLogging] = useState<ISODate[]>([]);

  const habits = useMemo(
    () =>
      snap.habits
        .filter((h) => h.showOnHome)
        .map((h) => habitView(h, snap.days.values(), today, year)),
    [snap, today, year],
  );
  const countries = useMemo(
    () => snap.countries.map((x) => countryView(x, snap.days.values(), today)),
    [snap, today],
  );
  const anyPlaces = useMemo(
    () => [...snap.days.values()].some((d) => d.places.length > 0),
    [snap.days],
  );
  const pick = (date: ISODate) => setLogging([date]);

  const addHabit = (
    <SmallButton onPress={() => router.push("/habits/new")}>
      Add a habit
    </SmallButton>
  );
  const addCountry = (
    <SmallButton onPress={() => router.push("/countries/new")}>
      Add a country
    </SmallButton>
  );

  return (
    <Screen
      // Room to scroll the last card above the log sheet.
      contentStyle={
        logging.length ? { paddingBottom: height * LOG_SHEET_SHARE } : undefined
      }
      dock={
        <Seg
          options={[
            { value: "habits", label: "Habits" },
            { value: "countries", label: "Countries" },
          ]}
          value={tab}
          onChange={setTab}
        />
      }
      overlay={
        <LogSheet
          selection={logging}
          today={today}
          onClose={() => setLogging([])}
        />
      }
    >
      <View style={{ marginTop: 4, marginBottom: 10 }}>
        <YearButton
          year={year}
          open={picking}
          onPress={() => setPicking(true)}
        />
      </View>
      {!snap.ready ? null : tab === "habits" ? (
        <>
          {habits.map((v) => (
            <HabitCard
              key={v.habit.id}
              view={v}
              year={year}
              today={today}
              onPick={pick}
            />
          ))}
          {snap.habits.length === 0 ? (
            <Empty title="No habits yet" action={addHabit}>
              Add something you do, or something you're cutting out. Its year
              fills in here as you log days.
            </Empty>
          ) : null}
          {snap.habits.length > habits.length ? (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: 4,
                paddingVertical: 4,
              }}
            >
              <T size={13} color={c.muted}>
                Hidden from Home:
              </T>
              {snap.habits
                .filter((h) => !h.showOnHome)
                .map((h) => (
                  <LinkText
                    key={h.id}
                    size={13}
                    onPress={() =>
                      router.push({
                        pathname: "/habits/[id]",
                        params: { id: h.id },
                      })
                    }
                  >
                    {h.name}
                  </LinkText>
                ))}
            </View>
          ) : null}
        </>
      ) : (
        <>
          {anyPlaces || snap.countries.length > 0 ? (
            <WhereCard snap={snap} year={year} today={today} onPick={pick} />
          ) : null}
          {countries.map((v) => (
            <CountryRow key={v.country.code} view={v} year={year} />
          ))}
          {snap.countries.length === 0 ? (
            <Empty title="No countries yet" action={addCountry}>
              Add a country to count your days there against a limit or a goal,
              like tax residency or Schengen.
            </Empty>
          ) : null}
        </>
      )}
      <YearPicker
        open={picking}
        onClose={() => setPicking(false)}
        year={year}
        currentYear={currentYear}
        onPick={setYear}
      />
    </Screen>
  );
}
