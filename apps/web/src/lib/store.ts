import IdbAdapter from "pouchdb-adapter-idb";

import type { Store } from "@dotyear/core";
import { createStore } from "@dotyear/core";

let store: Store | undefined;

/** Data stays in this browser (IndexedDB); CouchDB sync is optional (Settings). */
export function getStore() {
  store ??= createStore({ adapter: { plugin: IdbAdapter, name: "idb" } });
  return store;
}
