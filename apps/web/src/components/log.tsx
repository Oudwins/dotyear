import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";

import type { ISODate, LogChanges } from "@dotyear/core";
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
import { getStore } from "~/lib/store";
import { CountryPicker } from "./country-picker";
import {
  Button,
  cx,
  Dot,
  Flag,
  LinkButton,
  SectionTitle,
  Seg,
  TriBox,
} from "./primitives";
import { Sheet, SheetHead } from "./sheet";

/**
 * The checklist for picked days: places and habits, each ticked, unticked or
 * mixed. Saving writes the changes to every picked day.
 */
export function LogChecklist({
  selection,
  today,
  onSaved,
}: {
  selection: ISODate[];
  today: ISODate;
  onSaved: () => void;
}) {
  const snap = useSnapshot();
  const [changes, setChanges] = useState<LogChanges>(emptyChanges);
  const [adding, setAdding] = useState(false);

  const counts = useMemo(
    () => selectionCounts(snap.days, selection),
    [snap.days, selection],
  );
  const total = selection.length;
  const places = sheetPlaces(snap.countries, counts.places, changes);
  const ticked = places.filter(
    (c) =>
      itemState(counts.places.get(c) ?? 0, total, changes.places[c]) !== "off",
  );
  const showMidnight = asksMidnight(snap.countries) && ticked.length > 1;
  const color = (code: string) =>
    snap.countriesByCode.get(code)?.color ?? "var(--accent)";

  const save = async () => {
    await getStore().saveDays(applyLog(snap.days, selection, changes));
    setChanges(emptyChanges());
    onSaved();
  };

  const addPlace = async (code: string) => {
    if (!snap.countriesByCode.has(code))
      await getStore().saveCountry({
        code,
        color: nextSwatch(
          [...snap.habits, ...snap.countries].map((x) => x.color),
        ),
        rules: [],
        createdAt: today,
      });
    setChanges((c) => ({ ...c, places: { ...c.places, [code]: true } }));
  };

  const title = selectionTitle(selection);
  const nothing = places.length === 0 && snap.habits.length === 0;

  return (
    <>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        <SectionTitle
          className="mt-3 mb-2"
          action={
            <LinkButton onClick={() => setAdding(true)}>Add a place</LinkButton>
          }
        >
          Places
        </SectionTitle>
        {places.length > 0 ? (
          <div className="bg-surface overflow-hidden rounded-[18px]">
            {places.map((code) => {
              const n = counts.places.get(code) ?? 0;
              const state = itemState(n, total, changes.places[code]);
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={
                    state === "on" ? true : state === "mixed" ? "mixed" : false
                  }
                  onClick={() =>
                    setChanges((c) => ({
                      ...c,
                      places: { ...c.places, [code]: nextState(state) },
                    }))
                  }
                  className="border-line flex min-h-[44px] w-full items-center gap-[11px] border-b px-3.5 py-2 text-left last:border-b-0"
                >
                  <TriBox state={state} color={color(code)} />
                  <Flag code={code} size={18} />
                  <span className="flex-1 font-bold">{countryName(code)}</span>
                  {total > 1 &&
                    n > 0 &&
                    n < total &&
                    changes.places[code] === undefined && (
                      <span className="text-muted text-[12.5px]">
                        {n} of {total} days
                      </span>
                    )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-muted px-1 text-sm">
            Add the country you were in, and it counts from then on.
          </p>
        )}
        {ticked.length === 2 && !showMidnight && total === 1 && (
          <p className="text-muted px-1 pt-1.5 text-sm">
            This day counts for both.
          </p>
        )}
        {showMidnight && (
          <div className="mt-3">
            <div className="text-muted px-1 pb-1.5 text-sm">
              Where were you at midnight? One of your rules counts that way.
            </div>
            <Seg
              options={ticked.map((c) => ({ value: c, label: countryName(c) }))}
              value={
                changes.midnight ??
                (selection.length === 1
                  ? (snap.days.get(selection[0] ?? "")?.midnight ?? "")
                  : "")
              }
              onChange={(v) => setChanges((c) => ({ ...c, midnight: v }))}
            />
          </div>
        )}
        <SectionTitle className="mt-4 mb-2">Habits</SectionTitle>
        {snap.habits.length > 0 ? (
          <div className="bg-surface overflow-hidden rounded-[18px]">
            {snap.habits.map((h) => {
              const n = counts.habits.get(h.id) ?? 0;
              const state = itemState(n, total, changes.habits[h.id]);
              return (
                <button
                  key={h.id}
                  type="button"
                  aria-pressed={
                    state === "on" ? true : state === "mixed" ? "mixed" : false
                  }
                  onClick={() =>
                    setChanges((c) => ({
                      ...c,
                      habits: { ...c.habits, [h.id]: nextState(state) },
                    }))
                  }
                  className="border-line flex min-h-[44px] w-full items-center gap-[11px] border-b px-3.5 py-2 text-left last:border-b-0"
                >
                  <TriBox state={state} color={h.color} />
                  <Dot color={h.color} ring={h.kind === "avoid"} />
                  <span className="flex-1 font-bold">{h.name}</span>
                  {total > 1 && n > 0 && changes.habits[h.id] === undefined && (
                    <span className="text-muted text-[12.5px]">
                      {n} of {total} days
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-muted px-1 text-sm">
            No habits yet.{" "}
            <Link to="/habits/new" className="text-accent">
              Add a habit
            </Link>{" "}
            to log it here.
          </p>
        )}
      </div>
      <Button
        className={cx("mt-3 flex-none")}
        onClick={save}
        disabled={nothing && Object.keys(changes.places).length === 0}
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

/** Phone: the log sheet sits low and leaves the picked days visible above. */
export function LogSheet({
  selection,
  today,
  onClose,
}: {
  selection: ISODate[];
  today: ISODate;
  onClose: () => void;
}) {
  const title = selectionTitle(selection);
  return (
    <Sheet
      open={selection.length > 0}
      onClose={onClose}
      dim={false}
      label="Log days"
      className="h-[min(560px,62dvh)] lg:h-auto"
    >
      <SheetHead title={title.title} sub={title.sub} onClose={onClose} />
      <LogChecklist
        key={selection.join(",")}
        selection={selection}
        today={today}
        onSaved={onClose}
      />
    </Sheet>
  );
}
