import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import type { ISODate } from "@dotyear/core";
import { dateParts, snapshotViews } from "@dotyear/core";

import {
  CountryRow,
  HabitCard,
  HabitRow,
  WhereCard,
  WhereRow,
} from "~/components/cards";
import { LogSheet } from "~/components/log";
import { Empty, Seg } from "~/components/primitives";
import { YearButton, YearPicker } from "~/components/sheets";
import { Screen } from "~/components/shell";
import { useIsDesktop, useSnapshot, useToday } from "~/lib/hooks";

type Tab = "habits" | "countries";

export const Route = createFileRoute("/")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: Tab; year?: number } => ({
    tab: s.tab === "countries" ? "countries" : undefined,
    year: typeof s.year === "number" ? s.year : undefined,
  }),
  component: Home,
});

const addHabit = (
  <Link
    to="/habits/new"
    className="bg-accent rounded-[12px] px-4 py-2.5 font-bold text-white"
  >
    Add a habit
  </Link>
);
const addCountry = (
  <Link
    to="/countries/new"
    className="bg-accent rounded-[12px] px-4 py-2.5 font-bold text-white"
  >
    Add a country
  </Link>
);

function Home() {
  const snap = useSnapshot();
  const today = useToday();
  const desktop = useIsDesktop();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const currentYear = dateParts(today).year;
  const year = search.year ?? currentYear;
  const tab = search.tab ?? "habits";
  const [picking, setPicking] = useState(false);
  const [logging, setLogging] = useState<ISODate[]>([]);
  const pick = (date: ISODate) => setLogging([date]);

  const views = snapshotViews(snap, today);
  const habits = snap.habits.flatMap((h) => {
    const v = views.habits.get(h.id);
    return v && h.showOnHome ? [v] : [];
  });
  const countries = snap.countries.flatMap((c) => {
    const v = views.countries.get(c.code);
    return v ? [v] : [];
  });
  const anyPlaces = useMemo(
    () => [...snap.days.values()].some((d) => d.places.length),
    [snap.days],
  );

  if (!snap.ready) return <Screen>{null}</Screen>;

  const setYear = (y: number) =>
    void navigate({
      search: (s) => ({ ...s, year: y === currentYear ? undefined : y }),
    });
  const header = (
    <div className="mt-1 mb-2.5 flex items-center justify-between lg:mb-3.5">
      <YearButton
        year={year}
        open={picking}
        onClick={() => setPicking(true)}
        size={desktop ? "desktop" : "phone"}
      />
    </div>
  );
  const hidden = snap.habits.filter((h) => !h.showOnHome);
  const hiddenNote = hidden.length > 0 && (
    <p className="text-muted px-1 py-1 text-[13px]">
      Hidden from Home:{" "}
      {hidden.map((h, i) => (
        <span key={h.id}>
          {i > 0 && ", "}
          <Link to="/habits/$id" params={{ id: h.id }} className="text-accent">
            {h.name}
          </Link>
        </span>
      ))}
      . They still show in the Calendar.
    </p>
  );

  const body = desktop ? (
    <div className="flex flex-col gap-2.5">
      {habits.map((v) => (
        <HabitRow
          key={v.habit.id}
          view={v}
          year={year}
          today={today}
          onPick={pick}
        />
      ))}
      {habits.length === 0 && snap.habits.length === 0 && (
        <Empty title="No habits yet" action={addHabit}>
          Add something you do, or something you're cutting out. Its year fills
          in here as you log days.
        </Empty>
      )}
      {hiddenNote}
      {anyPlaces || snap.countries.length ? (
        <WhereRow snap={snap} year={year} today={today} onPick={pick} />
      ) : (
        <Empty title="No countries yet" action={addCountry}>
          Add a country to count your days there against a limit or a goal, like
          tax residency or Schengen.
        </Empty>
      )}
    </div>
  ) : (
    // Both tabs stay mounted; switching only changes which one shows.
    <>
      <div hidden={tab !== "habits"}>
        {habits.map((v) => (
          <HabitCard
            key={v.habit.id}
            view={v}
            year={year}
            today={today}
            onPick={pick}
          />
        ))}
        {snap.habits.length === 0 && (
          <Empty title="No habits yet" action={addHabit}>
            Add something you do, or something you're cutting out. Its year
            fills in here as you log days.
          </Empty>
        )}
        {hiddenNote}
      </div>
      <div hidden={tab !== "countries"}>
        {(anyPlaces || snap.countries.length > 0) && (
          <WhereCard snap={snap} year={year} today={today} onPick={pick} />
        )}
        {countries.map((v) => (
          <CountryRow key={v.country.code} view={v} year={year} />
        ))}
        {snap.countries.length === 0 && (
          <Empty title="No countries yet" action={addCountry}>
            Add a country to count your days there against a limit or a goal,
            like tax residency or Schengen.
          </Empty>
        )}
      </div>
    </>
  );

  return (
    <>
      <Screen
        dock={
          <Seg
            options={[
              { value: "habits", label: "Habits" },
              { value: "countries", label: "Countries" },
            ]}
            value={tab}
            onChange={(t) =>
              void navigate({
                search: (s) => ({ ...s, tab: t === "habits" ? undefined : t }),
              })
            }
          />
        }
      >
        {header}
        {body}
      </Screen>
      <YearPicker
        open={picking}
        onClose={() => setPicking(false)}
        year={year}
        currentYear={currentYear}
        onPick={setYear}
      />
      <LogSheet
        selection={logging}
        today={today}
        onClose={() => setLogging([])}
      />
    </>
  );
}
