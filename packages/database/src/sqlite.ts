import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

export function openDatabase(databaseUrl: string): Database.Database {
  const absolutePath = path.resolve(process.cwd(), databaseUrl);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  const db = new Database(absolutePath);
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");
  return db;
}

export function resolveDatabasePath(databaseUrl: string): string {
  return path.resolve(process.cwd(), databaseUrl);
}
