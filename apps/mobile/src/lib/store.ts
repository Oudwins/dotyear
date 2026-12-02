import "./polyfills";

import SQLiteAdapter from "pouchdb-adapter-react-native-sqlite";

import { createStore } from "@dotyear/core";

/** Data stays on the device in SQLite; CouchDB sync is optional (Settings). */
export const store = createStore({
  adapter: { plugin: SQLiteAdapter, name: "react-native-sqlite" },
});
