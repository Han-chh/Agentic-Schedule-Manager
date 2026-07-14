import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer } from "../../apps/server/src/app";

describe("health endpoint", () => {
  const app = createServer();

  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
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
        }
      }
    });
  });
});
