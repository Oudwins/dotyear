import { useCallback, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import type { ISODate } from "@dotyear/core";
import {
  countryName,
  countryView,
  dayLook,
  presenceLine,
  tint,
} from "@dotyear/core";

import { RuleCard } from "~/components/cards";
import { DetailCalendar } from "~/components/detail";
import { Empty, Flag } from "~/components/primitives";
import { NavRow, Screen } from "~/components/shell";
import { useSnapshot, useToday } from "~/lib/hooks";

export const Route = createFileRoute("/countries/$code/")({
  component: CountryPage,
});

function CountryPage() {
  const { code } = Route.useParams();
  const snap = useSnapshot();
  const today = useToday();
  const country = snap.countriesByCode.get(code);
  const view = useMemo(
    () => (country ? countryView(country, snap.days.values(), today) : null),
    [country, snap.days, today],
  );
  const look = useCallback(
    (date: ISODate) =>
      dayLook(snap.days.get(date), snap.countriesByCode, snap.habitsById),
    [snap],
  );

  if (!snap.ready) return <Screen>{null}</Screen>;
  if (!country || !view)
    return (
      <Screen narrow>
        <NavRow back="Home" />
        <Empty
          title={`${countryName(code)} isn't tracked`}
          action={
            <Link
              to="/countries/$code/edit"
              params={{ code }}
              className="text-accent"
            >
              Add it
            </Link>
          }
        >
          It may have been removed on another device.
        </Empty>
      </Screen>
    );

  const has = (d: ISODate) => view.presence.dates.has(d);
  return (
    <Screen narrow>
      <NavRow
        back="Home"
        action={
          <Link
            to="/countries/$code/edit"
            params={{ code }}
            className="text-accent text-base"
          >
            Edit
          </Link>
        }
      />
      <h1 className="display flex items-center gap-3 text-[32px] leading-[1.1] font-bold">
        <Flag code={code} size={30} />
        {countryName(code)}
      </h1>
      <div className="text-muted text-sm">
        {presenceLine(view.presence, today)}
      </div>
      {view.evaluated.map((e) => (
        <RuleCard
          key={e.status.rule.id}
          evaluated={e}
          country={country}
          today={today}
        />
      ))}
      {view.evaluated.length === 0 && (
        <div className="mt-3">
          <Empty
            title="No rules yet"
            action={
              <Link
                to="/countries/$code/edit"
                params={{ code }}
                className="bg-accent rounded-[12px] px-4 py-2.5 font-bold text-white"
              >
                Add a rule
              </Link>
            }
          >
            Add a limit to stay under, like tax residency or a visa, or a goal
            to reach.
          </Empty>
        </div>
      )}
      <DetailCalendar
        today={today}
        look={look}
        mode={{ kind: "country", tint: tint(country.color), has }}
        single={{ kind: "country", color: tint(country.color), has }}
      />
    </Screen>
  );
}
