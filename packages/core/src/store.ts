import HttpAdapter from "pouchdb-adapter-http";
import PouchDB from "pouchdb-core";
import replication from "pouchdb-replication";

import type { CountryCode } from "./countries";
import type { ISODate } from "./dates";
import type { Country, Day, Habit } from "./model";
import { dayChanged, isEmptyDay } from "./logging";

// Register once: hot reloads can evaluate this module again with the same PouchDB.
if (!("replicate" in PouchDB.prototype))
  PouchDB.plugin(HttpAdapter).plugin(replication);

/**
 * Data lives in a PouchDB database on the device (IndexedDB on the web,
 * SQLite on mobile). Optionally it syncs both ways with a CouchDB database,
 * so every device using the same database sees the same days.
 *
 * Documents: "habit:<id>", "country:<code>" and "day:<YYYY-MM-DD>". Sync
 * settings live in the "_local/sync" document, which never replicates.
 */

type HabitDoc = Habit & { type: "habit" };
type CountryDoc = Country & { type: "country" };
type DayDoc = Day & { type: "day" };
type Doc = HabitDoc | CountryDoc | DayDoc;
type StoredDoc = Doc & { _id: string; _rev?: string };
type WriteDoc = StoredDoc | { _id: string; _rev?: string; _deleted: true };

export interface Snapshot {
  ready: boolean;
  habits: Habit[];
  countries: Country[];
  days: ReadonlyMap<ISODate, Day>;
  habitsById: ReadonlyMap<string, Habit>;
  countriesByCode: ReadonlyMap<CountryCode, Country>;
}

export interface SyncConfig {
  enabled: boolean;
  url: string;
  username: string;
  password: string;
}

export type SyncState =
  | "off"
  | "connecting"
  | "syncing"
  | "synced"
  | "offline"
  | "error";

export interface SyncStatus {
  state: SyncState;
  error: string | null;
  lastSynced: number | null;
}

export interface StoreOptions {
  /** The local adapter plugin for this platform, and its name. */
  adapter: { plugin: PouchDB.Plugin; name: string };
  name?: string;
}

const SYNC_DOC = "_local/sync";
export const emptySyncConfig: SyncConfig = {
  enabled: false,
  url: "",
  username: "",
  password: "",
};

const idFor = {
  habit: (id: string) => `habit:${id}`,
  country: (code: string) => `country:${code}`,
  day: (date: string) => `day:${date}`,
};

function strip<T extends object>(doc: T) {
  const { _id, _rev, type, ...rest } = doc as T & {
    _id?: string;
    _rev?: string;
    type?: string;
  };
  void _id;
  void _rev;
  void type;
  return rest;
}

export function syncErrorMessage(err: unknown) {
  const e = (err ?? {}) as { status?: number; message?: string; name?: string };
  if (e.status === 401 || e.status === 403)
    return "Wrong username or password, or no access to this database.";
  if (e.status === 404) return "Database not found on the server.";
  if (e.status === 400)
    return "The server didn't accept the request. Check the URL.";
  const message = e.message ?? "";
  if (
    /fetch|network|Failed|ECONNREFUSED|ENOTFOUND/i.test(message) ||
    e.name === "TypeError"
  )
    return "Can't reach the server. Check the URL, your connection and CORS on CouchDB.";
  return message || "Sync failed.";
}

export function createStore(options: StoreOptions) {
  PouchDB.plugin(options.adapter.plugin);
  const db = new PouchDB<Doc>(options.name ?? "dotyear", {
    adapter: options.adapter.name,
  });

  const habits = new Map<string, Habit>();
  const countries = new Map<CountryCode, Country>();
  const days = new Map<ISODate, Day>();
  const revs = new Map<string, string>();

  let snapshot: Snapshot = build(false);
  const listeners = new Set<() => void>();

  function build(ready: boolean): Snapshot {
    const byCreation =
      <T extends { createdAt: string }>(key: (t: T) => string) =>
      (a: T, b: T) =>
        a.createdAt.localeCompare(b.createdAt) || key(a).localeCompare(key(b));
    return {
      ready,
      habits: [...habits.values()].sort(byCreation((h) => h.id)),
      countries: [...countries.values()].sort(byCreation((c) => c.code)),
      days: new Map(days),
      habitsById: new Map(habits),
      countriesByCode: new Map(countries),
    };
  }

  let scheduled = false;
  function publish() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      snapshot = build(true);
      listeners.forEach((l) => l());
    });
  }

  function apply(
    doc: StoredDoc | (PouchDB.Core.IdMeta & { _deleted?: boolean }),
  ) {
    const id = doc._id;
    if ("_deleted" in doc && doc._deleted) {
      revs.delete(id);
      if (id.startsWith("habit:")) habits.delete(id.slice(6));
      else if (id.startsWith("country:")) countries.delete(id.slice(8));
      else if (id.startsWith("day:")) days.delete(id.slice(4));
      return;
    }
    const d = doc as StoredDoc;
    if (d._rev) revs.set(id, d._rev);
    // Ignore anything else a shared CouchDB database may hold (design docs).
    if (id.startsWith("habit:")) habits.set(id.slice(6), strip(d) as Habit);
    else if (id.startsWith("country:"))
      countries.set(id.slice(8), strip(d) as Country);
    else if (id.startsWith("day:")) days.set(id.slice(4), strip(d) as Day);
  }

  let feed: PouchDB.Core.Changes<Doc> | null = null;
  const ready = (async () => {
    const all = await db.allDocs({ include_docs: true });
    for (const row of all.rows) if (row.doc) apply(row.doc as StoredDoc);
    snapshot = build(true);
    listeners.forEach((l) => l());
    feed = db
      .changes({ since: "now", live: true, include_docs: true })
      .on("change", (change) => {
        if (change.deleted) apply({ _id: change.id, _deleted: true });
        else if (change.doc) apply(change.doc as StoredDoc);
        publish();
      });
  })();

  async function write(docs: WriteDoc[]) {
    if (!docs.length) return;
    const withRevs = docs.map((d) => ({ ...d, _rev: revs.get(d._id) }));
    const results = await db.bulkDocs(
      withRevs as PouchDB.Core.PutDocument<Doc>[],
    );
    const retry: typeof withRevs = [];
    results.forEach((r, i) => {
      const doc = withRevs[i];
      if (!doc) return;
      if ("ok" in r && r.ok) {
        apply({ ...doc, _rev: r.rev } as StoredDoc);
      } else if ("status" in r && r.status === 409) retry.push(doc);
    });
    // Conflicts: someone else changed the doc (e.g. through sync). Take their
    // revision and write ours on top.
    for (const doc of retry) {
      const latest = await db.get(doc._id).catch(() => null);
      const res = await db.put({
        ...doc,
        _rev: latest?._rev,
      } as PouchDB.Core.PutDocument<Doc>);
      apply({ ...doc, _rev: res.rev } as StoredDoc);
    }
    publish();
  }

  /* ---------- sync ---------- */

  let syncConfig: SyncConfig = emptySyncConfig;
  let syncStatus: SyncStatus = { state: "off", error: null, lastSynced: null };
  const syncListeners = new Set<() => void>();
  let handler: PouchDB.Replication.Sync<Doc> | null = null;
  let generation = 0;

  function setStatus(next: Partial<SyncStatus>) {
    syncStatus = { ...syncStatus, ...next };
    syncListeners.forEach((l) => l());
  }

  function stopSync() {
    generation++;
    handler?.cancel();
    handler = null;
  }

  async function startSync() {
    stopSync();
    const cfg = syncConfig;
    if (!cfg.enabled || !cfg.url.trim()) {
      setStatus({ state: "off", error: null });
      return;
    }
    const mine = generation;
    setStatus({ state: "connecting", error: null });
    const remote = new PouchDB<Doc>(cfg.url.trim(), {
      ...(cfg.username
        ? { auth: { username: cfg.username, password: cfg.password } }
        : {}),
    });
    try {
      await remote.info();
    } catch (err) {
      if (mine === generation)
        setStatus({ state: "error", error: syncErrorMessage(err) });
      return;
    }
    if (mine !== generation) return;
    handler = db
      .sync(remote, { live: true, retry: true })
      .on("active", () => setStatus({ state: "syncing", error: null }))
      .on("paused", (err: unknown) =>
        err
          ? setStatus({ state: "offline", error: syncErrorMessage(err) })
          : setStatus({ state: "synced", error: null, lastSynced: Date.now() }),
      )
      .on("denied", (err) =>
        setStatus({ state: "error", error: syncErrorMessage(err) }),
      )
      .on("error", (err) =>
        setStatus({ state: "error", error: syncErrorMessage(err) }),
      );
  }

  const syncReady = (async () => {
    const doc = await db.get<SyncConfig>(SYNC_DOC).catch(() => null);
    if (doc) syncConfig = { ...emptySyncConfig, ...strip(doc) };
    syncListeners.forEach((l) => l());
    await startSync();
  })();

  return {
    db,
    ready,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,

    saveHabit: (habit: Habit) =>
      write([{ _id: idFor.habit(habit.id), type: "habit", ...habit }]),

    /** Removes the habit and its marks on every day. */
    async removeHabit(id: string) {
      const changed = [...days.values()]
        .filter((d) => d.habits.includes(id))
        .map((d) => ({ ...d, habits: d.habits.filter((h) => h !== id) }));
      await write([
        { _id: idFor.habit(id), _deleted: true },
        ...dayDocs(changed),
      ]);
    },

    saveCountry: (country: Country) =>
      write([
        { _id: idFor.country(country.code), type: "country", ...country },
      ]),

    /** Removes the country and every day logged there. */
    async removeCountry(code: CountryCode) {
      const changed = [...days.values()]
        .filter((d) => d.places.includes(code))
        .map((d) => {
          const day: Day = { ...d, places: d.places.filter((p) => p !== code) };
          if (day.midnight === code) delete day.midnight;
          return day;
        });
      await write([
        { _id: idFor.country(code), _deleted: true },
        ...dayDocs(changed),
      ]);
    },

    /** Saves logged days; days left with nothing on them are deleted. */
    saveDays: (updated: Day[]) => write(dayDocs(updated)),

    sync: {
      ready: syncReady,
      getConfig: () => syncConfig,
      getStatus: () => syncStatus,
      subscribe: (listener: () => void) => {
        syncListeners.add(listener);
        return () => syncListeners.delete(listener);
      },
      async setConfig(next: SyncConfig) {
        const existing = await db.get(SYNC_DOC).catch(() => null);
        await db.put({ _id: SYNC_DOC, _rev: existing?._rev, ...next } as never);
        syncConfig = next;
        syncListeners.forEach((l) => l());
        await startSync();
      },
      retry: () => startSync(),
    },

    async close() {
      stopSync();
      feed?.cancel();
      await db.close();
    },
  };

  function dayDocs(updated: Day[]) {
    return updated.flatMap((day): WriteDoc[] => {
      const id = idFor.day(day.date);
      if (!dayChanged(days.get(day.date), day)) return [];
      if (isEmptyDay(day))
        return revs.has(id) ? [{ _id: id, _deleted: true }] : [];
      return [{ _id: id, type: "day", ...day }];
    });
  }
}

export type Store = ReturnType<typeof createStore>;

function host(url: string) {
  const m = /^\w+:\/\/(?:[^@/]*@)?([^/]+)/.exec(url.trim());
  return m?.[1] ?? url;
}

/** Title and detail for the sync status in Settings. */
export function syncDescription(status: SyncStatus, config: SyncConfig) {
  const time = (ts: number) => {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  switch (status.state) {
    case "off":
      return {
        title: "Sync is off",
        detail: config.url
          ? `Everything stays on this device. Turn sync on to use ${host(config.url)}.`
          : "Everything stays on this device.",
      };
    case "connecting":
      return { title: "Connecting…", detail: host(config.url) };
    case "syncing":
      return { title: "Syncing…", detail: host(config.url) };
    case "synced":
      return {
        title: "Up to date",
        detail: `${host(config.url)}${status.lastSynced ? `, last synced ${time(status.lastSynced)}` : ""}`,
      };
    case "offline":
      return {
        title: "Waiting to reconnect",
        detail: `${status.error ?? "Offline."} Changes sync when the connection is back.`,
      };
    case "error":
      return { title: "Can't sync", detail: status.error ?? "Sync failed." };
  }
}
