import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer } from "../../apps/server/src/app";
import { resetPlannerServiceSingleton } from "../../apps/server/src/services";
import { resetDatabaseSingleton } from "../../packages/database/src/schema";

describe("health endpoint", () => {
  const databasePath = path.join(os.tmpdir(), `schedule-health-${crypto.randomUUID()}.db`);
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

  it("returns the shared envelope shape", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/health"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      success: true,
      error: null,
      data: {
        server: {
          status: "ok"
        },
        storage: {
          status: "ready"
        }
      }
    });
  });
});
