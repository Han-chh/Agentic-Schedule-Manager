import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const tempPaths: string[] = [];

function createCliEnv() {
  const databasePath = path.join(os.tmpdir(), `schedule-cli-${crypto.randomUUID()}.db`);
  tempPaths.push(databasePath);
  return {
    ...process.env,
    DATABASE_URL: databasePath
  };
}

function runCli(args: string[], env: NodeJS.ProcessEnv) {
  return execFileSync(path.resolve("node_modules/.bin/tsx"), ["apps/cli/src/index.ts", ...args], {
    cwd: process.cwd(),
    env,
    encoding: "utf8"
  });
}

afterEach(() => {
  for (const tempPath of tempPaths.splice(0)) {
    if (fs.existsSync(tempPath)) {
      fs.rmSync(tempPath, { force: true });
    }
  }
});

describe("schedule cli", () => {
  it("creates events and returns conflict exit code 4", () => {
    const env = createCliEnv();
    const createOutput = runCli(
      [
        "event",
        "create",
        "--date",
        "2026-07-14",
        "--title",
        "CLI Test",
        "--start",
        "09:00",
        "--end",
        "10:00",
        "--json"
      ],
      env
    );
    expect(JSON.parse(createOutput).success).toBe(true);

    const conflict = spawnSync(
      path.resolve("node_modules/.bin/tsx"),
      [
        "apps/cli/src/index.ts",
        "event",
        "create",
        "--date",
        "2026-07-14",
        "--title",
        "Overlap",
        "--start",
        "09:30",
        "--end",
        "10:30",
        "--json"
      ],
      {
        cwd: process.cwd(),
        env,
        encoding: "utf8"
      }
    );

    expect(conflict.status).toBe(4);
    expect(JSON.parse(conflict.stdout).error.code).toBe("SCHEDULE_CONFLICT");
  });

  it("sets reflection from a file and exports data", () => {
    const env = createCliEnv();
    const reflectionPath = path.join(os.tmpdir(), `reflection-${crypto.randomUUID()}.md`);
    fs.writeFileSync(reflectionPath, "A focused day.");

    runCli(
      [
        "reflection",
        "set",
        "--scope",
        "daily",
        "--scope-key",
        "2026-07-14",
        "--content-file",
        reflectionPath,
        "--json"
      ],
      env
    );
    const exportOutput = runCli(["export", "--json"], env);
    const exported = JSON.parse(exportOutput);

    expect(exported.data.version).toBe("1.0");
    expect(exported.data.reflections[0].content).toBe("A focused day.");
    fs.rmSync(reflectionPath, { force: true });
  });

  it("imports JSON files idempotently", () => {
    const env = createCliEnv();
    const importPath = path.join(os.tmpdir(), `plan-${crypto.randomUUID()}.json`);
    fs.writeFileSync(
      importPath,
      JSON.stringify({
        version: "1.0",
        events: [
          {
            externalId: "cli-event-1",
            title: "Imported CLI event",
            date: "2026-07-14",
            start: "11:00",
            end: "12:00"
          }
        ]
      })
    );

    const first = JSON.parse(runCli(["import", importPath, "--json"], env));
    const second = JSON.parse(runCli(["import", importPath, "--json"], env));

    expect(first.data.summary).toEqual({ created: 1, skipped: 0, failed: 0 });
    expect(second.data.summary).toEqual({ created: 0, skipped: 1, failed: 0 });
    fs.rmSync(importPath, { force: true });
  });
});
