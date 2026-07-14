import type Database from "better-sqlite3";
import { getServerConfig } from "../../shared/src/config/env";
import { runMigrations } from "./migrations";
import { openDatabase } from "./sqlite";

let singletonDb: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (singletonDb) {
    return singletonDb;
  }

  const db = openDatabase(getServerConfig().databaseUrl);
  runMigrations(db);
  singletonDb = db;
  return db;
}

export function createDatabase(databaseUrl: string): Database.Database {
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
