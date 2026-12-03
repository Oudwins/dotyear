import { describe, expect, it } from "vitest";

import type { Habit } from "./model";
import { mockDays, TODAY } from "./fixtures.test-util";
import { habitCell, habitFigures, habitShortCount, habitStats } from "./habits";
import { habitView } from "./views";

const mom: Habit = {
  id: "mom",
  name: "Called mom",
  kind: "do",
  color: "#2F6FEB",
  remindAfter: 14,
  showOnHome: true,
  createdAt: "2026-01-01",
};
const alcohol: Habit = {
  id: "alc",
  name: "Alcohol",
  kind: "avoid",
  color: "#1E9466",
  remindAfter: null,
  showOnHome: true,
  createdAt: "2026-01-01",
};

const days = mockDays({
  mom: ["2026-11-05", "2026-11-19", "2026-10-22"],
  alc: ["2026-11-06", "2026-11-08", "2026-10-01"],
});

describe("something I do", () => {
  const { stats } = habitView(mom, days.values(), TODAY);
  it("counts days since the last time", () => {
    expect(stats.count).toBe(12);
    expect(stats.unit).toBe("days since");
    expect(stats.lastLine).toBe("Last done Thu 19 Nov");
    expect(stats.timesInYear).toBe(3);
    expect(stats.usualGap).toBe(14);
    expect(stats.longestGap).toBe(14);
    expect(stats.due).toBe(false);
    expect(habitShortCount(mom, stats)).toBe("12 days");
  });

  it("uses the singular for one day", () => {
    const s = habitStats(mom, ["2026-11-30"], TODAY);
    expect(s.count).toBe(1);
    expect(s.unit).toBe("day since");
  });

  it("is empty before the first time", () => {
    const s = habitStats(mom, [], TODAY);
    expect(s.count).toBeNull();
    expect(s.lastLine).toBe("Not done yet");
    // Due only once the reminder's days have passed since it was added.
    expect(s.due).toBe(true);
    expect(habitStats({ ...mom, createdAt: TODAY }, [], TODAY).due).toBe(false);
  });

  it("flags it once the reminder is due", () => {
    expect(
      habitStats({ ...mom, remindAfter: 10 }, ["2026-11-19"], TODAY).due,
    ).toBe(true);
  });
});

describe("something I'm cutting out", () => {
  const view = habitView(alcohol, days.values(), TODAY);
  it("counts days without it and the streaks", () => {
    expect(view.stats.count).toBe(23);
    expect(view.stats.unit).toBe("days without");
    expect(view.stats.lastLine).toBe("Last logged Sun 8 Nov");
    expect(view.stats.currentStreak).toBe(23);
    // 1 Jan to 30 Sep, before the first logged day.
    expect(view.stats.longestStreak).toBe(273);
    expect(habitFigures(alcohol, view.stats, 2026).map((f) => f.label)).toEqual(
      ["times logged in 2026", "current streak", "longest streak"],
    );
  });

  it("colors the heatmap: slips and the current streak", () => {
    const cell = (d: string) =>
      habitCell(alcohol, view.logged, view.stats.last, d, TODAY);
    expect(cell("2026-11-08")).toBe("slip");
    expect(cell("2026-11-09")).toBe("on");
    expect(cell("2026-11-07")).toBe("empty");
    expect(cell("2026-12-02")).toBe("future");
  });

  it("keeps planned days out of the stats but shows them", () => {
    const ahead = mockDays({ mom: ["2026-11-19", "2026-12-20"] });
    const v = habitView(mom, ahead.values(), TODAY);
    expect(v.stats.lastLine).toBe("Last done Thu 19 Nov");
    expect(v.stats.timesInYear).toBe(1);
    const cell = (d: string) =>
      habitCell(mom, v.logged, v.stats.last, d, TODAY, v.planned);
    expect(cell("2026-12-20")).toBe("planned");
    expect(cell("2026-12-21")).toBe("future");
  });

  it("counts from when it was added when nothing is logged", () => {
    const s = habitStats({ ...alcohol, createdAt: "2026-11-21" }, [], TODAY);
    expect(s.count).toBe(11);
    expect(s.currentStreak).toBe(s.longestStreak);
    expect(s.lastLine).toBe("Nothing logged yet");
  });
});
