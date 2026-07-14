import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer } from "../../apps/server/src/app";
import { resetPlannerServiceSingleton } from "../../apps/server/src/services";
import { resetDatabaseSingleton } from "../../packages/database/src/schema";

describe("event api", () => {
  const databasePath = path.join(os.tmpdir(), `schedule-api-${crypto.randomUUID()}.db`);
  process.env.DATABASE_URL = databasePath;
  resetPlannerServiceSingleton();
  resetDatabaseSingleton();
  const app = createServer();
  let eventId = "";

  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    resetPlannerServiceSingleton();
    resetDatabaseSingleton();
    if (fs.existsSync(databasePath)) {
      fs.rmSync(databasePath, { force: true });
    }
  });

  it("creates an event", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/events",
      payload: {
        title: "API planning",
        date: "2026-07-14",
        start: "09:00",
        end: "10:00"
      }
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    eventId = body.data.id;
    expect(body.success).toBe(true);
  });

  it("returns conflict errors as 409", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/events",
      payload: {
        title: "Conflict",
        date: "2026-07-14",
        start: "09:30",
        end: "10:30"
      }
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({
      success: false,
      error: {
        code: "SCHEDULE_CONFLICT"
      }
    });
  });

  it("updates and fetches the event", async () => {
    const patchResponse = await app.inject({
      method: "PATCH",
      url: `/api/events/${eventId}`,
      payload: {
        end: "10:30"
      }
    });

    expect(patchResponse.statusCode).toBe(200);

    const getResponse = await app.inject({
      method: "GET",
      url: `/api/events/${eventId}`
    });

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.json().data.endMinute).toBe(630);
  });

  it("returns day aggregate data", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/day/2026-07-14"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      success: true,
      data: {
        date: "2026-07-14",
        events: [{ id: eventId }]
      }
    });
  });
});
