import type { FastifyInstance } from "fastify";
import { createSuccessEnvelope } from "../../../../packages/shared/src/api/envelope";
import { getServerConfig } from "../../../../packages/shared/src/config/env";
import { getDatabase } from "../../../../packages/database/src/schema";

export function registerHealthRoutes(app: FastifyInstance) {
  app.get("/api/health", async () => {
    const config = getServerConfig();
    getDatabase();
    return createSuccessEnvelope({
      server: {
        status: "ok",
        host: config.host,
        port: config.port
      },
      storage: {
        status: "ready",
        path: config.databaseUrl
      }
    });
  });
}
