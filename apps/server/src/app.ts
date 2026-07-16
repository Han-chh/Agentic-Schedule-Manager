import path from "node:path";
import { existsSync } from "node:fs";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { getDatabase } from "../../../packages/database/src/schema";
import { registerHealthRoutes } from "./routes/health";
import { registerEventRoutes } from "./routes/events";
import { registerTodoRoutes } from "./routes/todos";
import { registerGoalRoutes } from "./routes/goals";
import { registerReflectionRoutes } from "./routes/reflections";
import { registerAggregateRoutes } from "./routes/aggregates";
import { registerSettingsRoutes } from "./routes/settings";
import { registerExportRoutes } from "./routes/export";
import { registerTaxonomyRoutes } from "./routes/taxonomy";
import { registerImportRoutes } from "./routes/import";
import { registerBackupRoutes } from "./routes/backup";
import { registerUpdateRoutes } from "./routes/updates";
import { getServerConfig } from "../../../packages/shared/src/config/env";

export function createServer() {
  const app = Fastify({
    logger: false
  });
  const webDistPath = path.resolve(process.cwd(), "apps/web/dist");
  getDatabase();

  if (existsSync(webDistPath)) {
    void app.register(fastifyStatic, {
      root: webDistPath,
      prefix: "/"
    });
  } else {
    app.get("/", async () => ({
      success: true,
      data: {
        name: "agentic-schedule-manager",
        status: "ok"
      },
      error: null
    }));
  }

  registerHealthRoutes(app);
  registerEventRoutes(app);
  registerTodoRoutes(app);
  registerGoalRoutes(app);
  registerReflectionRoutes(app);
  registerAggregateRoutes(app);
  registerSettingsRoutes(app);
  registerExportRoutes(app);
  registerTaxonomyRoutes(app);
  registerImportRoutes(app);
  registerBackupRoutes(app);
  registerUpdateRoutes(app);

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
