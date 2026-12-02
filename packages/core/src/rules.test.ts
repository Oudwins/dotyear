import { describe, expect, it } from "vitest";

import type { Rule } from "./model";
import { ruleProblems, yearStartPeriod } from "./editor";
import { mockDays, TODAY } from "./fixtures.test-util";
import { makeRule } from "./model";
import { countryPresence, presenceLine } from "./places";
import {
  evaluateRule,
  primaryRule,
  reachAdvice,
  ruleDescription,
  ruleSummary,
  ruleTarget,
  ruleWording,
  stayAdvice,
} from "./rules";

const days = mockDays();
const list = [...days.values()];

const rule = (over: Partial<Rule>, country = "ES"): Rule => ({
  ...makeRule("tax", country),
  ...over,
});

describe("calendar year limit (Spain tax residency)", () => {
  const { status, forecast } = evaluateRule(rule({}), list, TODAY);

  it("counts days this year", () => {
    expect(status.used).toBe(141);
    expect(status.target).toBe(183);
    expect(status.left).toBe(42);
    expect(status.resetsOn).toBe("2027-01-01");
    expect(status.state).toBe("ok");
  });

  it("forecasts staying until a date", () => {
    expect(forecast("2026-12-20")).toEqual({ date: "2026-12-20", count: 160 });
    // Stops at the end of the period.
    expect(forecast("2027-03-01").date).toBe("2026-12-31");
  });

  it("knows you can stay until the reset", () => {
    expect(status.canStayUntil).toBe("2026-12-31");
    expect(status.safeUntilReset).toBe(true);
  });

  it("words it like the mockup", () => {
    const w = ruleWording(status);
    expect(w.of).toBe("of 183 days used");
    expect(w.left).toBe("42 left, resets 1 Jan");
    expect(w.home).toBe("42 left this year");
    expect(w.summary).toBe("183 days per calendar year");
    expect(ruleDescription(status.rule)).toBe(
      "Crossed at more than 183 days, 1 Jan to 31 Dec",
    );
  });
});

describe("crossed at", () => {
  it("more than vs at least shifts the line by one day", () => {
    expect(
      ruleTarget({ aim: "stay-under", days: 183, crossedAt: "more-than" }),
    ).toBe(183);
    expect(
      ruleTarget({ aim: "stay-under", days: 183, crossedAt: "at-least" }),
    ).toBe(182);
    expect(
      ruleTarget({ aim: "reach", days: 183, crossedAt: "more-than" }),
    ).toBe(184);
    expect(ruleTarget({ aim: "reach", days: 183, crossedAt: "at-least" })).toBe(
      183,
    );
  });

  it("warns near a limit and flags going over", () => {
    const th = (days: number) =>
      evaluateRule(rule({ days, alert: 5 }, "TH"), list, TODAY).status;
    expect(th(60).state).toBe("warn");
    expect(th(60).left).toBe(2);
    expect(th(50).state).toBe("over");
    expect(ruleWording(th(50)).home).toBe("Over by 8");
    expect(th(120).state).toBe("ok");
  });
});

describe("rolling window goal (Portugal)", () => {
  const pt = rule(
    { aim: "reach", period: { kind: "rolling", days: 365 } },
    "PT",
  );
  const { status } = evaluateRule(pt, list, TODAY);

  it("counts the last 12 months toward the goal", () => {
    expect(status.used).toBe(47);
    expect(status.target).toBe(184);
    expect(status.toGo).toBe(137);
    expect(status.window).toEqual({ from: "2025-12-02", to: TODAY });
  });

  it("shows when days drop out", () => {
    expect(status.dropOuts).toEqual([
      { from: "2027-08-01", to: "2027-09-02", count: 33 },
      { from: "2027-11-01", to: "2027-11-14", count: 14 },
    ]);
  });

  it("finds the earliest date to reach it from tomorrow", () => {
    expect(status.earliestReach).toBe("2027-04-17");
    expect(reachAdvice(status)).toBe(
      "Be there every day from tomorrow and you'd reach it on 17 Apr 2027.",
    );
  });

  it("words it", () => {
    const w = ruleWording(status);
    expect(w.of).toBe("of 184 days in the last 12 months");
    expect(w.home).toBe("137 to go");
    expect(ruleSummary(pt)).toBe("183 days in any 12 months");
  });
});

describe("Schengen", () => {
  const schengen = makeRule("schengen", "ES");
  const { status } = evaluateRule(schengen, list, TODAY);

  it("counts Spain and Portugal together, each day once", () => {
    // 180 days back from 1 Dec: 5 Jun to 1 Dec. Spain 5 Jun–1 Jul (27),
    // Portugal and Spain 1 Aug–16 Oct (77, 2 Sep once), 1 Nov–1 Dec (31).
    expect(status.used).toBe(27 + 77 + 31);
    expect(status.state).toBe("over");
  });

  it("works out how long you could stay when arriving today", () => {
    const fresh = evaluateRule(schengen, [], TODAY).status;
    expect(fresh.used).toBe(0);
    expect(fresh.canStayUntil).toBe("2027-02-28"); // 90 days from 1 Dec
  });
});

describe("each stay", () => {
  it("counts the stay running today", () => {
    const { status } = evaluateRule(
      rule({ period: { kind: "stay" }, days: 90 }),
      list,
      TODAY,
    );
    expect(status.used).toBe(18);
    expect(status.currentStay).toEqual({
      from: "2026-11-14",
      to: TODAY,
      length: 18,
    });
    expect(status.canStayUntil).toBe("2027-02-11");
  });

  it("is zero when not there now, with the last stay", () => {
    const { status } = evaluateRule(
      rule({ period: { kind: "stay" }, days: 180 }, "MX"),
      list,
      TODAY,
    );
    expect(status.used).toBe(0);
    expect(status.lastStay?.length).toBe(22);
    expect(ruleWording(status).home).toBe("Not there now, last stay 22 days");
  });
});

describe("year from a date (UK tax year)", () => {
  const uk = rule(
    { days: 90, period: { kind: "year", starts: "04-06" } },
    "GB",
  );
  const { status } = evaluateRule(uk, list, TODAY);
  it("counts from 6 Apr", () => {
    expect(status.used).toBe(31);
    expect(status.window).toEqual({ from: "2026-04-06", to: "2027-04-05" });
    expect(ruleWording(status).home).toBe("59 left until 5 Apr");
    expect(ruleSummary(uk)).toBe("90 days per year from 6 Apr");
  });
});

describe("goals with a deadline", () => {
  it("falls behind when there aren't enough days left", () => {
    const { status } = evaluateRule(
      rule({ aim: "reach", alert: 0 }, "PT"),
      list,
      TODAY,
    );
    expect(status.used).toBe(47);
    expect(status.earliestReach).toBeNull();
    expect(status.state).toBe("behind");
  });
});

describe("midnight rules and validity", () => {
  it("counts only where you were at midnight on a day in two places", () => {
    const d = mockDays();
    const nov14 = d.get("2026-11-14");
    if (nov14) nov14.midnight = "ES";
    const pt = rule(
      { dayCounts: "midnight", period: { kind: "rolling", days: 365 } },
      "PT",
    );
    expect(evaluateRule(pt, [...d.values()], TODAY).status.used).toBe(46);
  });

  it("ignores days outside the dates a rule is in force", () => {
    const { status } = evaluateRule(
      rule({ validFrom: "2026-11-01" }),
      list,
      TODAY,
    );
    expect(status.used).toBe(18);
    const future = evaluateRule(
      rule({ validFrom: "2027-01-01" }),
      list,
      TODAY,
    ).status;
    expect(future.state).toBe("off");
  });
});

describe("primary rule for Home", () => {
  it("picks the limit closest to being crossed", () => {
    const a = evaluateRule(
      rule({ id: "a", days: 180 }, "TH"),
      list,
      TODAY,
    ).status;
    const b = evaluateRule(
      rule({ id: "b", days: 60 }, "TH"),
      list,
      TODAY,
    ).status;
    const c = evaluateRule(
      rule({ id: "c", aim: "reach" }, "TH"),
      list,
      TODAY,
    ).status;
    expect(primaryRule([a, b, c])?.rule.id).toBe("b");
    expect(primaryRule([c])?.rule.id).toBe("c");
  });
});

describe("presence", () => {
  it("knows the current stay", () => {
    const es = countryPresence("ES", list, TODAY);
    expect(presenceLine(es, TODAY)).toBe("Here now, day 18 of this stay");
    expect(es.inYear(2026)).toBe(141);
    const pt = countryPresence("PT", list, TODAY);
    expect(presenceLine(pt, TODAY)).toBe("Last here 14 Nov");
  });
});

describe("review fixes", () => {
  it("doesn't project days after the rule's end date", () => {
    const goal = rule(
      { aim: "reach", days: 19, crossedAt: "at-least", validTo: "2026-12-10" },
      "FR",
    );
    const { status, forecast } = evaluateRule(goal, list, TODAY);
    // 2 Dec to 10 Dec is only 9 days, so 19 can't be reached before it ends.
    expect(status.earliestReach).toBeNull();
    expect(status.deadline).toBe("2026-12-10");
    expect(status.state).toBe("behind");
    expect(forecast("2026-12-31").count).toBe(10); // 1 to 10 Dec
  });

  it("says arriving today would cross a full limit", () => {
    const { status } = evaluateRule(
      rule({ days: 58, period: { kind: "rolling", days: 365 } }, "TH"),
      list,
      TODAY,
    );
    expect(status.left).toBe(0);
    expect(status.crossesToday).toBe(true);
    expect(status.canStayUntil).toBeNull();
    expect(stayAdvice(status, TODAY)).toBe("Arriving today would cross it.");
  });

  it("finds rules that can't be saved", () => {
    expect(ruleProblems(rule({}))).toEqual([]);
    expect(ruleProblems(rule({ name: " ", countries: [] }))).toHaveLength(2);
    expect(
      ruleProblems(
        rule({ days: 90, period: { kind: "rolling", days: 60 } }),
      )[0],
    ).toMatch(/can't fit/);
    expect(
      ruleProblems(rule({ period: { kind: "year", starts: "04-31" } })),
    ).toEqual(["The year can't start on that date."]);
    expect(
      ruleProblems(rule({ validFrom: "2026-05-01", validTo: "2026-04-01" })),
    ).toHaveLength(1);
    expect(yearStartPeriod(2, 31)).toEqual({ kind: "year", starts: "02-28" });
  });
});
