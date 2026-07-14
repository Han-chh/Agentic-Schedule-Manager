import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerSettingsRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/settings", async (_request, reply) => {
    try {
      return sendSuccess(reply, service.getSettings());
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.patch("/api/settings", async (request, reply) => {
    try {
      return sendSuccess(
        reply,
        service.updateSettings(request.body as Parameters<typeof service.updateSettings>[0])
      );
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
