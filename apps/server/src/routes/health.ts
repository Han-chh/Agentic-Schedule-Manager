import type { FastifyInstance } from "fastify";
import { createSuccessEnvelope } from "../../../../packages/shared/src/api/envelope";
import { getServerConfig } from "../../../../packages/shared/src/config/env";

export function registerHealthRoutes(app: FastifyInstance) {
  app.get("/api/health", async () => {
    const config = getServerConfig();
    return createSuccessEnvelope({
      server: {
        status: "ok",
        host: config.host,
        port: config.port
      },
      storage: {
        status: "pending",
        path: config.databaseUrl
      }
    });
  });
}
