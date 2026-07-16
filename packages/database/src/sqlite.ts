import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import type { AppDatabase } from "./types";

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as {
  DatabaseSync: typeof DatabaseSyncType;
};

export function openDatabase(databaseUrl: string): AppDatabase {
  const absolutePath = path.resolve(process.cwd(), databaseUrl);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  const db = new DatabaseSync(absolutePath);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA journal_mode = WAL");
  return db;
}

export function resolveDatabasePath(databaseUrl: string): string {
  return path.resolve(process.cwd(), databaseUrl);
}
