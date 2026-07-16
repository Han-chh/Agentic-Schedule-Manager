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
  return execFileSync(process.execPath, ["--no-warnings=ExperimentalWarning", "--import", "tsx", "apps/cli/src/index.ts", ...args], {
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
  it("exposes updater status for agent console workflows", () => {
    const env = createCliEnv();
    const status = JSON.parse(runCli(["update", "status", "--json"], env));

    expect(status.success).toBe(true);
    expect(status.data).toMatchObject({
      status: "IDLE",
      step: "IDLE",
      progress: 0,
      restartRequired: false
    });
  });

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
      process.execPath,
      [
        "--no-warnings=ExperimentalWarning",
        "--import",
        "tsx",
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

  it("imports a JSON export on another database", () => {
    const sourceEnv = createCliEnv();
    const targetEnv = createCliEnv();
    const exportPath = path.join(os.tmpdir(), `schedule-export-${crypto.randomUUID()}.json`);

    const event = JSON.parse(
      runCli(
        [
          "event",
          "create",
          "--date",
          "2026-07-14",
          "--title",
          "Cross-device event",
          "--start",
          "13:00",
          "--end",
          "14:00",
          "--json"
        ],
        sourceEnv
      )
    ).data;
    runCli(["event", "complete", "--id", event.id, "--json"], sourceEnv);

    const todo = JSON.parse(
      runCli(
        [
          "todo",
          "create",
          "--date",
          "2026-07-14",
          "--title",
          "Cross-device todo",
          "--priority",
          "HIGH",
          "--json"
        ],
        sourceEnv
      )
    ).data;
    runCli(["todo", "complete", "--id", todo.id, "--json"], sourceEnv);

    runCli(
      [
        "goal",
        "create",
        "--scope",
        "daily",
        "--scope-key",
        "2026-07-14",
        "--title",
        "Cross-device goal",
        "--status",
        "DONE",
        "--json"
      ],
      sourceEnv
    );
    runCli(
      [
        "reflection",
        "set",
        "--scope",
        "daily",
        "--scope-key",
        "2026-07-14",
        "--content",
        "Cross-device reflection",
        "--json"
      ],
      sourceEnv
    );

    const exported = JSON.parse(runCli(["export", "--json"], sourceEnv)).data;
    fs.writeFileSync(exportPath, JSON.stringify(exported, null, 2));
    const importResult = JSON.parse(runCli(["import", exportPath, "--json"], targetEnv)).data;
    expect(importResult.summary.failed).toBe(0);

    const targetDay = JSON.parse(
      runCli(["day", "get", "--date", "2026-07-14", "--json"], targetEnv)
    ).data;
    expect(targetDay.events[0].title).toBe("Cross-device event");
    expect(targetDay.events[0].status).toBe("DONE");
    expect(targetDay.todos[0].title).toBe("Cross-device todo");
    expect(targetDay.todos[0].status).toBe("DONE");
    expect(targetDay.goals[0].title).toBe("Cross-device goal");
    expect(targetDay.goals[0].status).toBe("DONE");
    expect(targetDay.reflection.content).toBe("Cross-device reflection");

    fs.rmSync(exportPath, { force: true });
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

  it("covers the agent planning workflow through CLI commands", () => {
    const env = createCliEnv();

    const event = JSON.parse(
      runCli(
        [
          "event",
          "create",
          "--date",
          "2026-07-14",
          "--title",
          "Doctor visit",
          "--start",
          "08:00",
          "--end",
          "09:00",
          "--json"
        ],
        env
      )
    ).data;
    expect(event.status).toBe("PLANNED");

    const updatedEvent = JSON.parse(
      runCli(["event", "update", "--id", event.id, "--location", "Clinic", "--json"], env)
    ).data;
    expect(updatedEvent.location).toBe("Clinic");
    expect(JSON.parse(runCli(["event", "get", "--id", event.id, "--json"], env)).data.id).toBe(
      event.id
    );
    expect(JSON.parse(runCli(["event", "complete", "--id", event.id, "--json"], env)).data.status).toBe(
      "DONE"
    );
    expect(JSON.parse(runCli(["event", "reopen", "--id", event.id, "--json"], env)).data.status).toBe(
      "PLANNED"
    );
    expect(JSON.parse(runCli(["event", "cancel", "--id", event.id, "--json"], env)).data.status).toBe(
      "CANCELLED"
    );

    const todo = JSON.parse(
      runCli(
        [
          "todo",
          "create",
          "--date",
          "2026-07-14",
          "--title",
          "Buy batteries",
          "--priority",
          "HIGH",
          "--json"
        ],
        env
      )
    ).data;
    expect(todo.priority).toBe("HIGH");
    expect(JSON.parse(runCli(["todo", "update", "--id", todo.id, "--priority", "LOW", "--json"], env)).data.priority).toBe(
      "LOW"
    );
    expect(JSON.parse(runCli(["todo", "get", "--id", todo.id, "--json"], env)).data.id).toBe(
      todo.id
    );
    expect(JSON.parse(runCli(["todo", "complete", "--id", todo.id, "--json"], env)).data.status).toBe(
      "DONE"
    );
    expect(JSON.parse(runCli(["todo", "reopen", "--id", todo.id, "--json"], env)).data.status).toBe(
      "OPEN"
    );

    const dailyGoal = JSON.parse(
      runCli(
        [
          "goal",
          "create",
          "--scope",
          "daily",
          "--scope-key",
          "2026-07-14",
          "--title",
          "Finish daily plan",
          "--json"
        ],
        env
      )
    ).data;
    expect(JSON.parse(runCli(["goal", "get", "--id", dailyGoal.id, "--json"], env)).data.id).toBe(
      dailyGoal.id
    );
    expect(JSON.parse(runCli(["goal", "update", "--id", dailyGoal.id, "--description", "Agent editable", "--json"], env)).data.description).toBe(
      "Agent editable"
    );
    expect(JSON.parse(runCli(["goal", "complete", "--id", dailyGoal.id, "--json"], env)).data.status).toBe(
      "DONE"
    );
    expect(JSON.parse(runCli(["goal", "reopen", "--id", dailyGoal.id, "--json"], env)).data.status).toBe(
      "OPEN"
    );

    const scopedGoalCases: Array<[string, string]> = [
      ["weekly", "2026-W29"],
      ["monthly", "2026-07"],
      ["yearly", "2026"]
    ];

    for (const [scope, scopeKey] of scopedGoalCases) {
      const goal = JSON.parse(
        runCli(
          [
            "goal",
            "create",
            "--scope",
            scope,
            "--scope-key",
            scopeKey,
            "--title",
            `${scope} target`,
            "--json"
          ],
          env
        )
      ).data;
      const goals = JSON.parse(
        runCli(["goal", "list", "--scope", scope, "--scope-key", scopeKey, "--json"], env)
      ).data;
      expect(goals.some((item: { id: string }) => item.id === goal.id)).toBe(true);
    }

    const reflection = JSON.parse(
      runCli(
        [
          "reflection",
          "set",
          "--scope",
          "daily",
          "--scope-key",
          "2026-07-14",
          "--content",
          "Kept fixed-time work separate from flexible todos.",
          "--json"
        ],
        env
      )
    ).data;
    expect(reflection.content).toContain("fixed-time");
    expect(
      JSON.parse(
        runCli(["reflection", "get", "--scope", "daily", "--scope-key", "2026-07-14", "--json"], env)
      ).data.content
    ).toContain("flexible todos");

    expect(JSON.parse(runCli(["day", "get", "--date", "2026-07-14", "--json"], env)).data.events).toHaveLength(
      1
    );
    expect(JSON.parse(runCli(["week", "get", "--scope-key", "2026-W29", "--json"], env)).data.todos).toHaveLength(
      1
    );
    expect(JSON.parse(runCli(["month", "get", "--scope-key", "2026-07", "--json"], env)).data.goals.length).toBeGreaterThan(
      0
    );
    expect(JSON.parse(runCli(["year", "get", "--scope-key", "2026", "--json"], env)).data.goals.length).toBeGreaterThan(
      0
    );

    expect(JSON.parse(runCli(["todo", "delete", "--id", todo.id, "--json"], env)).data.deleted).toBe(
      true
    );
    expect(
      JSON.parse(runCli(["goal", "delete", "--id", dailyGoal.id, "--json"], env)).data.deleted
    ).toBe(true);
    expect(
      JSON.parse(runCli(["event", "delete", "--id", event.id, "--json"], env)).data.deleted
    ).toBe(true);
  });
});
