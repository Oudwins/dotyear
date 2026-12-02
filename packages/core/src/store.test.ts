import MemoryAdapter from "pouchdb-adapter-memory";
import { afterEach, describe, expect, it } from "vitest";

import type { Habit } from "./model";
import type { Store } from "./store";
import { makeRule } from "./model";
import { createStore } from "./store";

const adapter = { plugin: MemoryAdapter, name: "memory" };
const habit: Habit = {
  id: "h1",
  name: "Gym",
  kind: "do",
  color: "#E0443E",
  remindAfter: null,
  showOnHome: true,
  createdAt: "2026-01-01",
};

let open: Store[] = [];
const make = (name: string) => {
  const s = createStore({ adapter, name });
  open.push(s);
  return s;
};
const closeAll = async () => {
  await Promise.all(open.map((s) => s.close()));
  open = [];
};
afterEach(closeAll);

const tick = () => new Promise((r) => setTimeout(r, 20));

describe("store", () => {
  it("starts empty", async () => {
    const store = make("empty");
    await store.ready;
    const snap = store.getSnapshot();
    expect(snap.ready).toBe(true);
    expect(snap.habits).toEqual([]);
    expect(snap.days.size).toBe(0);
  });

  it("saves habits, countries and days, and reloads them", async () => {
    const store = make("roundtrip");
    await store.ready;
    await store.saveHabit(habit);
    await store.saveCountry({
      code: "ES",
      color: "#D4A000",
      rules: [makeRule("tax", "ES")],
      createdAt: "2026-01-01",
    });
    await store.saveDays([
      { date: "2026-11-14", places: ["ES", "PT"], habits: ["h1"] },
    ]);
    await tick();
    expect(store.getSnapshot().days.get("2026-11-14")?.places).toEqual([
      "ES",
      "PT",
    ]);

    // Saving again updates in place (revisions are tracked).
    await store.saveHabit({ ...habit, name: "Gym session" });
    await store.saveDays([
      { date: "2026-11-14", places: ["ES"], habits: ["h1"] },
    ]);
    await tick();
    await closeAll();

    const again = make("roundtrip");
    await again.ready;
    const snap = again.getSnapshot();
    expect(snap.habits.map((h) => h.name)).toEqual(["Gym session"]);
    expect(snap.countries[0]?.rules[0]?.days).toBe(183);
    expect(snap.days.get("2026-11-14")?.places).toEqual(["ES"]);
  });

  it("deletes days left empty and cleans up removed habits and countries", async () => {
    const store = make("cleanup");
    await store.ready;
    await store.saveHabit(habit);
    await store.saveCountry({
      code: "PT",
      color: "#2D8A57",
      rules: [],
      createdAt: "2026-01-01",
    });
    await store.saveDays([
      { date: "2026-11-01", places: ["PT"], habits: ["h1"] },
      { date: "2026-11-02", places: ["PT"], habits: [] },
    ]);
    await store.removeCountry("PT");
    await tick();
    expect(store.getSnapshot().days.has("2026-11-02")).toBe(false);
    expect(store.getSnapshot().days.get("2026-11-01")?.places).toEqual([]);
    await store.removeHabit("h1");
    await tick();
    expect(store.getSnapshot().days.size).toBe(0);
    expect(store.getSnapshot().habits).toEqual([]);
  });

  it("keeps sync settings on the device and reports errors", async () => {
    const store = make("sync");
    await store.sync.ready;
    expect(store.sync.getStatus().state).toBe("off");
    await store.sync.setConfig({
      enabled: true,
      url: "http://127.0.0.1:9/dotyear",
      username: "a",
      password: "b",
    });
    // Unreachable isn't fatal: it keeps retrying in the background.
    expect(["offline", "syncing"]).toContain(store.sync.getStatus().state);
    expect(store.sync.getStatus().error ?? "").toMatch(/reach the server|^$/);
    const all = await store.db.allDocs();
    expect(all.rows).toHaveLength(0); // _local docs never replicate or list
    await closeAll();
    const again = make("sync");
    await again.sync.ready;
    expect(again.sync.getConfig().url).toBe("http://127.0.0.1:9/dotyear");
    await again.sync.setConfig({ ...again.sync.getConfig(), enabled: false });
    expect(again.sync.getStatus().state).toBe("off");
  });

  it("merges a day changed on two devices before they synced", async () => {
    const a = make("device-a");
    const b = make("device-b");
    await Promise.all([a.ready, b.ready]);
    await a.saveDays([{ date: "2026-12-03", places: ["ES"], habits: ["gym"] }]);
    await a.db.replicate.to(b.db);
    await tick();
    // Offline edits on both: A adds Portugal, B removes gym.
    await a.saveDays([
      { date: "2026-12-03", places: ["ES", "PT"], habits: ["gym"] },
    ]);
    await b.saveDays([{ date: "2026-12-03", places: ["ES"], habits: [] }]);
    for (let i = 0; i < 3; i++) {
      await a.db.sync(b.db);
      await tick();
      await tick();
    }
    const expected = { date: "2026-12-03", places: ["ES", "PT"], habits: [] };
    expect(a.getSnapshot().days.get("2026-12-03")).toEqual(expected);
    expect(b.getSnapshot().days.get("2026-12-03")).toEqual(expected);
    const doc = await a.db.get("day:2026-12-03", { conflicts: true });
    expect(doc._conflicts ?? []).toEqual([]);
  });

  it("keeps a clear on one device when another adds to the same day", async () => {
    const a = make("clear-a");
    const b = make("clear-b");
    await Promise.all([a.ready, b.ready]);
    await a.saveDays([{ date: "2026-12-04", places: [], habits: ["gym"] }]);
    await a.db.replicate.to(b.db);
    await tick();
    await a.saveDays([{ date: "2026-12-04", places: [], habits: [] }]); // cleared
    await b.saveDays([{ date: "2026-12-04", places: ["ES"], habits: ["gym"] }]);
    for (let i = 0; i < 3; i++) {
      await a.db.sync(b.db);
      await tick();
      await tick();
    }
    const expected = { date: "2026-12-04", places: ["ES"], habits: [] };
    expect(a.getSnapshot().days.get("2026-12-04")).toEqual(expected);
    expect(b.getSnapshot().days.get("2026-12-04")).toEqual(expected);
  });

  it("leaves a conflict for a device that has the shared version", async () => {
    const a = make("fresh-a");
    const b = make("fresh-b");
    const c = make("fresh-c");
    await Promise.all([a.ready, b.ready, c.ready]);
    await a.saveDays([{ date: "2026-12-05", places: [], habits: ["gym"] }]);
    await a.db.replicate.to(b.db);
    await tick();
    await a.saveDays([{ date: "2026-12-05", places: [], habits: [] }]);
    await b.saveDays([{ date: "2026-12-05", places: ["ES"], habits: ["gym"] }]);
    // C only gets the two branches (no shared body), and must not union them.
    await a.db.replicate.to(c.db);
    await b.db.replicate.to(c.db);
    await tick();
    await tick();
    const onC = await c.db.get("day:2026-12-05", { conflicts: true });
    expect(onC._conflicts?.length ?? 0).toBe(1);
    // Once A and B meet, the clear survives everywhere.
    for (let i = 0; i < 3; i++) {
      await a.db.sync(b.db);
      await a.db.sync(c.db);
      await tick();
      await tick();
    }
    const expected = { date: "2026-12-05", places: ["ES"], habits: [] };
    expect(c.getSnapshot().days.get("2026-12-05")).toEqual(expected);
  });

  it("only lets plain hex colors through", async () => {
    const store = make("colors");
    await store.ready;
    await store.db.put({
      _id: "habit:x",
      type: "habit",
      id: "x",
      name: "X",
      kind: "do",
      color: 'red"><img src=x onerror=alert(1)>',
      remindAfter: null,
      showOnHome: true,
      createdAt: "2026-01-01",
    } as never);
    await tick();
    expect(store.getSnapshot().habitsById.get("x")?.color).toBe("#9AA6AE");
  });
});
