import path from "node:path";
import { existsSync } from "node:fs";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { registerHealthRoutes } from "./routes/health";
import { getServerConfig } from "../../../packages/shared/src/config/env";

export function createServer() {
  const app = Fastify({
    logger: false
  });
  const webDistPath = path.resolve(process.cwd(), "apps/web/dist");

  if (existsSync(webDistPath)) {
    void app.register(fastifyStatic, {
      root: webDistPath,
      prefix: "/"
    });
  } else {
    app.get("/", async () => ({
      success: true,
      data: {
        name: "schedule-manager",
        status: "ok"
      },
      error: null
    }));
  }

  registerHealthRoutes(app);

  return app;
}

export async function startServer() {
  const config = getServerConfig();
  const app = createServer();
  await app.listen({
    host: config.host,
    port: config.port
  });
  return app;
}
