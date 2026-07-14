import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerExportRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/export", async (_request, reply) => {
    try {
      return sendSuccess(reply, service.exportData());
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
