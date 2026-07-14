import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerBackupRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.post("/api/backup", async (request, reply) => {
    try {
      const body = request.body as { outputDir?: string } | undefined;
      return sendSuccess(reply, service.backupDatabase(body?.outputDir));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
