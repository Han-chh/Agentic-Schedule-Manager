import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PlannerService } from "../../packages/domain/src/services/planner-service";
import { ScheduleConflictError } from "../../packages/domain/src/errors";
import { createDatabase } from "../../packages/database/src/schema";
import { PlannerRepository } from "../../packages/database/src/planner-repository";

const tempPaths: string[] = [];

function createService() {
  const tempPath = path.join(os.tmpdir(), `schedule-manager-test-${crypto.randomUUID()}.db`);
  tempPaths.push(tempPath);
  const db = createDatabase(tempPath);
  return {
    db,
    service: new PlannerService(new PlannerRepository(db))
  };
}

afterEach(() => {
  for (const tempPath of tempPaths.splice(0)) {
    if (fs.existsSync(tempPath)) {
      fs.rmSync(tempPath, { force: true });
    }
  }
});

describe("planner service", () => {
  it("creates and lists events", () => {
    const { service, db } = createService();
    const event = service.createEvent({
      title: "Design review",
      date: "2026-07-14",
      start: "09:00",
      end: "10:00"
    });

    expect(event.id).toMatch(/^evt_/);
    expect(service.listEvents("2026-07-14")).toHaveLength(1);
    db.close();
  });

  it("rejects conflicting events", () => {
    const { service, db } = createService();
    service.createEvent({
      title: "Focus block",
      date: "2026-07-14",
      start: "09:00",
      end: "10:00"
    });

    expect(() =>
      service.createEvent({
        title: "Overlap",
        date: "2026-07-14",
        start: "09:30",
        end: "10:30"
      })
    ).toThrowError(ScheduleConflictError);
    db.close();
  });

  it("upserts one reflection per scope", () => {
    const { service, db } = createService();
    service.setReflection({
      scopeType: "DAILY",
      scopeKey: "2026-07-14",
      content: "first"
    });
    const updated = service.setReflection({
      scopeType: "DAILY",
      scopeKey: "2026-07-14",
      content: "second"
    });

    expect(updated.content).toBe("second");
    expect(service.getReflection("DAILY", "2026-07-14")?.content).toBe("second");
    db.close();
  });

  it("aggregates day plan data", () => {
    const { service, db } = createService();
    service.createEvent({
      title: "Plan",
      date: "2026-07-14",
      start: "09:00",
      end: "10:00"
    });
    service.createTodo({
      title: "Write notes",
      date: "2026-07-14"
    });
    service.createGoal({
      scopeType: "DAILY",
      scopeKey: "2026-07-14",
      title: "Complete planning"
    });

    const plan = service.getDayPlan("2026-07-14");
    expect(plan.events).toHaveLength(1);
    expect(plan.todos).toHaveLength(1);
    expect(plan.goals).toHaveLength(1);
    expect(plan.scopeKeys.week).toBe("2026-W29");
    db.close();
  });
});
