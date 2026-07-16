import fs from "node:fs";
import path from "node:path";
import type { AppDatabase } from "./types";

function getMigrationFiles(): string[] {
  const migrationDir = path.resolve(process.cwd(), "packages/database/drizzle");
  return fs
    .readdirSync(migrationDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

export function runMigrations(db: AppDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      executed_at TEXT NOT NULL
    );
  `);

  const appliedRows = db.prepare("SELECT id FROM schema_migrations ORDER BY id").all() as Array<{
    id: string;
  }>;
  const appliedIds = new Set(appliedRows.map((row) => String(row.id)));

  for (const fileName of getMigrationFiles()) {
    if (appliedIds.has(fileName)) {
      continue;
    }

    const sql = fs.readFileSync(
      path.resolve(process.cwd(), "packages/database/drizzle", fileName),
      "utf8"
    );

    try {
      db.exec("BEGIN IMMEDIATE");
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (id, executed_at) VALUES (?, ?)").run(
        fileName,
        new Date().toISOString()
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
