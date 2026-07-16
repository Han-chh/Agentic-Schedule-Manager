import { getServerConfig } from "../../shared/src/config/env";
import { runMigrations } from "./migrations";
import { openDatabase } from "./sqlite";
import type { AppDatabase } from "./types";

let singletonDb: AppDatabase | null = null;

export function getDatabase(): AppDatabase {
  if (singletonDb) {
    return singletonDb;
  }

  const db = openDatabase(getServerConfig().databaseUrl);
  runMigrations(db);
  singletonDb = db;
  return db;
}

export function createDatabase(databaseUrl: string): AppDatabase {
  const db = openDatabase(databaseUrl);
  runMigrations(db);
  return db;
}

export function resetDatabaseSingleton(): void {
  if (singletonDb) {
    singletonDb.close();
    singletonDb = null;
  }
}
