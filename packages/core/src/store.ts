import HttpAdapter from "pouchdb-adapter-http";
import PouchDB from "pouchdb-core";
import replication from "pouchdb-replication";

import type { CountryCode } from "./countries";
import type { ISODate } from "./dates";
import type { Country, Day, Habit } from "./model";
import { dayChanged, isEmptyDay, mergeDays } from "./logging";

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
  /** Set when the data on this device couldn't be opened. */
  error: string | null;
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

/**
 * Colors arrive from other devices through sync and end up in styles and
 * markup, so only plain hex colors are let through.
 */
export function safeColor(color: unknown) {
  return typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)
    ? color
    : "#9AA6AE";
}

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

  let loadError: string | null = null;
  let snapshot: Snapshot = build(false);
  const listeners = new Set<() => void>();

  function build(ready: boolean): Snapshot {
    const byCreation =
      <T extends { createdAt: string }>(key: (t: T) => string) =>
      (a: T, b: T) =>
        a.createdAt.localeCompare(b.createdAt) || key(a).localeCompare(key(b));
    return {
      ready,
      error: loadError,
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
    if (id.startsWith("habit:")) {
      const habit = strip(d) as Habit;
      habits.set(id.slice(6), { ...habit, color: safeColor(habit.color) });
    } else if (id.startsWith("country:")) {
      const country = strip(d) as Country;
      countries.set(id.slice(8), {
        ...country,
        color: safeColor(country.color),
      });
    } else if (id.startsWith("day:")) {
      // Cleared days are kept as empty docs (see dayDocs); they aren't shown.
      const day = strip(d) as Day;
      if (isEmptyDay(day)) days.delete(day.date);
      else days.set(day.date, day);
    }
  }

  let feed: PouchDB.Core.Changes<Doc> | null = null;
  const ready = (async () => {
    const all = await db
      .allDocs({ include_docs: true, conflicts: true, update_seq: true })
      .catch((err: unknown) => {
        // Show the app (with the error) rather than nothing at all.
        loadError = err instanceof Error ? err.message : String(err);
        return null;
      });
    if (!all) {
      snapshot = build(true);
      listeners.forEach((l) => l());
      return;
    }
    for (const row of all.rows) if (row.doc) apply(row.doc as StoredDoc);
    snapshot = build(true);
    listeners.forEach((l) => l());
    for (const row of all.rows)
      if (row.doc?._conflicts?.length) void resolveConflicts(row.id);
    // Start where allDocs left off so nothing synced in between is missed.
    feed = db
      .changes({
        since: all.update_seq ?? "now",
        live: true,
        include_docs: true,
        conflicts: true,
      })
      .on("change", (change) => {
        if (change.deleted) apply({ _id: change.id, _deleted: true });
        else if (change.doc) apply(change.doc as StoredDoc);
        if (change.doc?._conflicts?.length) void resolveConflicts(change.id);
        publish();
      });
  })();

  const asDay = (doc: object | null | undefined) =>
    doc && !("_deleted" in doc && doc._deleted)
      ? (strip(doc) as Day)
      : undefined;

  /**
   * Two devices changed the same doc before syncing. Days are merged (see
   * mergeDays) into the winning revision; for habits and countries the
   * winning revision stays. Losing revisions are deleted. Writing only when
   * the merge differs from the winner lets devices settle on one result.
   */
  const resolving = new Set<string>();
  const recheck = new Set<string>();
  async function resolveConflicts(id: string) {
    // A change that arrives mid-resolution is looked at again afterwards.
    if (resolving.has(id)) {
      recheck.add(id);
      return;
    }
    resolving.add(id);
    try {
      const winner = await db.get(id, { conflicts: true, revs: true });
      const losers = winner._conflicts ?? [];
      if (!losers.length) return;
      const history = (d: { _revisions?: { start: number; ids: string[] } }) =>
        (d._revisions?.ids ?? []).map(
          (rid, i) => `${(d._revisions?.start ?? 0) - i}-${rid}`,
        );
      const winnerRevs = new Set(history(winner));
      let merged = asDay(winner);
      const deletes: WriteDoc[] = [];
      for (const rev of losers) {
        const loser = await db.get(id, { rev, revs: true });
        if (!id.startsWith("day:")) {
          deletes.push({ _id: id, _rev: rev, _deleted: true });
          continue;
        }
        const common = history(loser).find((r) => winnerRevs.has(r));
        let base: Day | undefined;
        if (common) {
          const shared = await db.get(id, { rev: common }).catch(() => null);
          // Without the shared version a clear can't be told from a missing
          // entry. Leave it to a device that has it (the ones that made the
          // edits do).
          if (!shared) continue;
          base = asDay(shared) ?? { date: id.slice(4), places: [], habits: [] };
        }
        deletes.push({ _id: id, _rev: rev, _deleted: true });
        const theirs = asDay(loser);
        if (merged && theirs) merged = mergeDays(base, merged, theirs);
      }
      // Save the merge first; only then drop the losing revisions. If the
      // winner moved on meanwhile, this throws and the next change retries.
      if (merged && dayChanged(asDay(winner), merged))
        await db.put({ ...merged, _id: id, _rev: winner._rev, type: "day" });
      await db.bulkDocs(deletes as PouchDB.Core.PutDocument<Doc>[]);
    } catch (err) {
      // The winner moved on (a save or another device): look again.
      if ((err as { status?: number }).status === 409) recheck.add(id);
    } finally {
      resolving.delete(id);
      if (recheck.delete(id)) void resolveConflicts(id);
    }
  }

  async function write(docs: WriteDoc[]) {
    if (!docs.length) return;
    // What each day looked like before this change, for merging on conflict.
    const bases = new Map(
      docs.map((d) => [
        d._id,
        d._id.startsWith("day:") ? days.get(d._id.slice(4)) : undefined,
      ]),
    );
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
    // Someone else changed the doc meanwhile (e.g. through sync). Days get
    // our change merged into theirs; habits and countries take ours.
    for (const doc of retry) {
      for (let attempt = 0; ; attempt++) {
        const latest = await db.get(doc._id).catch(() => null);
        let next: WriteDoc = { ...doc, _rev: latest?._rev };
        if (doc._id.startsWith("day:")) {
          const date = doc._id.slice(4);
          const empty: Day = { date, places: [], habits: [] };
          const merged = mergeDays(
            bases.get(doc._id),
            asDay(doc) ?? empty,
            asDay(latest) ?? empty,
          );
          next = { ...merged, _id: doc._id, _rev: latest?._rev, type: "day" };
        }
        try {
          const res = await db.put(next as PouchDB.Core.PutDocument<Doc>);
          apply({ ...next, _rev: res.rev } as StoredDoc);
          break;
        } catch (err) {
          // Changed again in between: merge with the newer one.
          if ((err as { status?: number }).status !== 409 || attempt >= 4)
            throw err;
        }
      }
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
      if (mine !== generation) return;
      const status = (err as { status?: number } | null)?.status;
      // A wrong password or URL won't fix itself. Anything else (offline,
      // server down) keeps retrying in the background.
      if (
        status === 400 ||
        status === 401 ||
        status === 403 ||
        status === 404
      ) {
        setStatus({ state: "error", error: syncErrorMessage(err) });
        return;
      }
      setStatus({ state: "offline", error: syncErrorMessage(err) });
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
    // Ready once the settings are read; connecting carries on by itself.
    void startSync();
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

    /** Saves logged days; a day left with nothing on it is kept empty. */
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
      // A cleared day stays as an empty doc rather than a deletion, so a
      // clear on one device merges with edits on another like any change.
      if (isEmptyDay(day) && !revs.has(id)) return [];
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
