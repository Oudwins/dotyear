import { describe, expect, it } from "vitest";

import {
  dateRange,
  formatRange,
  heatmapLayout,
  monthCells,
  weekday,
} from "./dates";
import { mockDays } from "./fixtures.test-util";
import {
  applyLog,
  emptyChanges,
  itemState,
  mergeDays,
  midnightQuestion,
  selectionCounts,
  selectionTitle,
  sheetHabits,
  sheetPlaces,
} from "./logging";
import { makeRule } from "./model";
import { yearStrips } from "./views";

const days = mockDays({ gym: ["2026-11-02", "2026-11-03", "2026-11-05"] });
const nov1to14 = dateRange("2026-11-01", "2026-11-14");

describe("log sheet", () => {
  it("shows ticked, unticked and mixed items", () => {
    const counts = selectionCounts(days, nov1to14);
    expect(itemState(counts.places.get("PT") ?? 0, 14, undefined)).toBe("on");
    expect(itemState(counts.places.get("ES") ?? 0, 14, undefined)).toBe(
      "mixed",
    );
    expect(itemState(counts.habits.get("gym") ?? 0, 14, undefined)).toBe(
      "mixed",
    );
    expect(itemState(0, 14, undefined)).toBe("off");
    expect(itemState(3, 14, false)).toBe("off");
  });

  it("writes changes to every picked day and leaves mixed items alone", () => {
    const changes = { ...emptyChanges(), places: { ES: true } };
    const updated = applyLog(days, nov1to14, changes);
    expect(
      updated.every((d) => d.places.includes("ES") && d.places.includes("PT")),
    ).toBe(true);
    expect(updated.filter((d) => d.habits.includes("gym"))).toHaveLength(3);
  });

  it("clears where you were at midnight when it no longer applies", () => {
    const one = applyLog(days, ["2026-11-14"], {
      places: {},
      habits: {},
      midnight: "ES",
    });
    expect(one[0]?.midnight).toBe("ES");
    const after = applyLog(
      new Map([["2026-11-14", one[0] ?? { date: "", places: [], habits: [] }]]),
      ["2026-11-14"],
      {
        places: { ES: false },
        habits: {},
      },
    );
    expect(after[0]?.midnight).toBeUndefined();
  });

  it("titles the picked days", () => {
    expect(selectionTitle(nov1to14)).toEqual({
      title: "1–14 Nov",
      sub: "14 days",
      save: "Save 14 days",
    });
    expect(selectionTitle(["2026-11-14"]).save).toBe("Save day");
    expect(selectionTitle(["2026-11-03", "2026-11-19"]).title).toBe("2 days");
  });
});

describe("dates", () => {
  it("formats ranges", () => {
    expect(formatRange("2026-11-28", "2026-12-03")).toBe("28 Nov – 3 Dec");
    expect(formatRange("2026-12-28", "2027-01-03")).toBe(
      "28 Dec 2026 – 3 Jan 2027",
    );
  });

  it("lays out weeks from Monday", () => {
    expect(weekday("2026-11-01")).toBe(6); // a Sunday
    expect(weekday("2026-12-01")).toBe(1); // a Tuesday
    const cells = monthCells(2026, 11);
    expect(cells[0]?.date).toBe("2026-10-26");
    expect(cells).toHaveLength(42);
    const year = heatmapLayout("2026-01-01", "2026-12-31");
    expect(year.lead).toBe(3);
    expect(year.columns).toBe(53);
    expect(year.months).toHaveLength(12);
  });
});

describe("log sheet order", () => {
  it("lists places and habits A to Z, whatever is ticked", () => {
    const changes = { ...emptyChanges(), places: { PT: true } };
    const counts = new Map([["TH", 2]]);
    expect(sheetPlaces([], counts, changes)).toEqual(["PT", "TH"]);
    const habit = (name: string) => ({
      id: name,
      name,
      kind: "do" as const,
      color: "#000",
      remindAfter: null,
      showOnHome: true,
      createdAt: "2026-01-01",
    });
    expect(
      sheetHabits([habit("Reading"), habit("Alcohol")]).map((h) => h.name),
    ).toEqual(["Alcohol", "Reading"]);
  });
});

describe("year picker", () => {
  it("lists every year from the first logged one to next year, with months that have entries", () => {
    const strips = yearStrips(
      [{ date: "2024-03-02", places: [], habits: ["x"] }],
      2026,
    );
    expect(strips.map((s) => s.year)).toEqual([2024, 2025, 2026, 2027]);
    expect(strips[0]?.months[2]).toBe(true);
    expect(strips[1]?.any).toBe(false);
  });
});

describe("merging a day changed in two places", () => {
  const base = { date: "2026-12-03", places: ["ES"], habits: ["gym"] };
  it("keeps additions from both sides and removals from either", () => {
    const a = { ...base, places: ["ES", "PT"] }; // added Portugal
    const b = { ...base, habits: [] }; // removed gym
    expect(mergeDays(base, a, b)).toEqual({
      date: base.date,
      places: ["ES", "PT"],
      habits: [],
    });
  });
  it("unions both sides without a common base", () => {
    const a = { date: base.date, places: ["ES"], habits: [] };
    const b = { date: base.date, places: [], habits: ["gym"] };
    expect(mergeDays(undefined, a, b)).toEqual({
      date: base.date,
      places: ["ES"],
      habits: ["gym"],
    });
  });
});

describe("midnight question", () => {
  const countries = [
    {
      code: "GB",
      color: "#000",
      createdAt: "2026-01-01",
      rules: [{ ...makeRule("tax", "GB"), dayCounts: "midnight" as const }],
    },
  ];
  const day = (date: string, places: string[], midnight?: string) => ({
    date,
    places,
    habits: [],
    ...(midnight ? { midnight } : {}),
  });

  it("needs an answer when a day ends up in two places", () => {
    const days = new Map([["2026-12-01", day("2026-12-01", ["GB"])]]);
    const changes = { ...emptyChanges(), places: { FR: true } };
    const q = midnightQuestion(countries, days, ["2026-12-01"], changes);
    expect(q.ask).toBe(true);
    expect(q.missing).toBe(true);
    const answered = midnightQuestion(countries, days, ["2026-12-01"], {
      ...changes,
      midnight: "GB",
    });
    expect(answered.missing).toBe(false);
    // Unticking the answered place makes it missing again.
    const unticked = midnightQuestion(countries, days, ["2026-12-01"], {
      ...changes,
      places: { FR: true, GB: false, ES: true },
      midnight: "GB",
    });
    expect(unticked.missing).toBe(true);
  });

  it("doesn't ask when every day has one place, and keeps other days' answers", () => {
    const days = new Map([
      ["2026-10-01", day("2026-10-01", ["MX"])],
      ["2026-10-02", day("2026-10-02", ["ES"])],
      ["2026-10-03", day("2026-10-03", ["GB", "ES"], "GB")],
      ["2026-10-07", day("2026-10-07", ["ES", "FR"], "FR")],
    ]);
    expect(
      midnightQuestion(
        countries,
        days,
        ["2026-10-01", "2026-10-02"],
        emptyChanges(),
      ).ask,
    ).toBe(false);
    const all = ["2026-10-03", "2026-10-07"];
    expect(midnightQuestion(countries, days, all, emptyChanges()).missing).toBe(
      false,
    );
    const saved = applyLog(days, all, {
      ...emptyChanges(),
      habits: { gym: true },
      midnight: "GB",
    });
    expect(saved.map((d) => d.midnight)).toEqual(["GB", "FR"]);
  });

  it("lets you save when the picked days share no place", () => {
    const days = new Map([
      ["2026-10-01", day("2026-10-01", ["FR", "DE"])],
      ["2026-10-09", day("2026-10-09", ["AT", "IT"])],
    ]);
    const sel = ["2026-10-01", "2026-10-09"];
    expect(midnightQuestion(countries, days, sel, emptyChanges()).missing).toBe(
      true,
    );
    const q = midnightQuestion(countries, days, sel, {
      ...emptyChanges(),
      midnight: "FR",
    });
    expect(q.missing).toBe(false);
    expect(q.answer).toBe("FR");
  });
});
