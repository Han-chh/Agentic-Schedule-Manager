import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer } from "../../apps/server/src/app";
import { resetPlannerServiceSingleton } from "../../apps/server/src/services";
import { resetDatabaseSingleton } from "../../packages/database/src/schema";

describe("settings taxonomy and export api", () => {
  const databasePath = path.join(os.tmpdir(), `schedule-api-export-${crypto.randomUUID()}.db`);
  process.env.DATABASE_URL = databasePath;
  resetPlannerServiceSingleton();
  resetDatabaseSingleton();
  const app = createServer();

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

  it("reads and updates settings", async () => {
    const getResponse = await app.inject({
      method: "GET",
      url: "/api/settings"
    });

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.json().data).toMatchObject({
      allowLanAccess: false,
      timeGridStartMinute: 360,
      timeGridEndMinute: 1320
    });

    const patchResponse = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      payload: {
        timezone: "Asia/Shanghai",
        locale: "zh-CN",
        timeGridStartMinute: 420,
        timeGridEndMinute: 1320
      }
    });

    expect(patchResponse.statusCode).toBe(200);
    expect(patchResponse.json().data).toMatchObject({
      timezone: "Asia/Shanghai",
      locale: "zh-CN",
      timeGridStartMinute: 420,
      timeGridEndMinute: 1320
    });

    const invalidResponse = await app.inject({
      method: "PATCH",
      url: "/api/settings",
      payload: {
        timeGridStartMinute: 1320,
        timeGridEndMinute: 420
      }
    });

    expect(invalidResponse.statusCode).toBe(400);
  });

  it("upserts categories and tags", async () => {
    const categoryResponse = await app.inject({
      method: "POST",
      url: "/api/categories",
      payload: {
        name: "Work",
        color: "#0c8a86"
      }
    });

    const tagResponse = await app.inject({
      method: "POST",
      url: "/api/tags",
      payload: {
        name: "deep-work",
        color: "#f59f6c"
      }
    });

    expect(categoryResponse.statusCode).toBe(201);
    expect(tagResponse.statusCode).toBe(201);
    expect(categoryResponse.json().data.name).toBe("Work");
    expect(tagResponse.json().data.name).toBe("deep-work");
  });

  it("exports a versioned data envelope", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/export"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data).toMatchObject({
      version: "1.0",
      categories: [{ name: "Work" }],
      tags: [{ name: "deep-work" }],
      settings: {
        timezone: "Asia/Shanghai"
      }
    });
  });

  it("imports data and creates a backup", async () => {
    const importResponse = await app.inject({
      method: "POST",
      url: "/api/import?source=api-test",
      payload: {
        version: "1.0",
        todos: [
          {
            externalId: "todo-api-1",
            title: "Imported from API",
            date: "2026-07-14"
          }
        ]
      }
    });

    expect(importResponse.statusCode).toBe(200);
    expect(importResponse.json().data.summary).toEqual({ created: 1, skipped: 0, failed: 0 });

    const backupDir = path.join(os.tmpdir(), `schedule-backup-${crypto.randomUUID()}`);
    const backupResponse = await app.inject({
      method: "POST",
      url: "/api/backup",
      payload: {
        outputDir: backupDir
      }
    });

    expect(backupResponse.statusCode).toBe(200);
    expect(fs.existsSync(backupResponse.json().data.path)).toBe(true);
    fs.rmSync(backupDir, { recursive: true, force: true });
  });
});
