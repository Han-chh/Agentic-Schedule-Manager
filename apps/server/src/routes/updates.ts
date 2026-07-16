import type { FastifyInstance, FastifyReply } from "fastify";
import { getUpdateService } from "../services";
import { createErrorEnvelope } from "../../../../packages/shared/src/api/envelope";
import { sendSuccess } from "./helpers";

function sendUpdateError(reply: FastifyReply, error: unknown) {
  const message = error instanceof Error ? error.message : "The update operation failed.";
  return reply.status(409).send(createErrorEnvelope("UPDATE_FAILED", message));
}

export function registerUpdateRoutes(app: FastifyInstance) {
  const service = getUpdateService();

  app.get("/api/updates/check", async (_request, reply) => {
    try {
      return sendSuccess(reply, await service.checkForUpdates());
    } catch (error) {
      return sendUpdateError(reply, error);
    }
  });

  app.get("/api/updates/status", async (_request, reply) => {
    return sendSuccess(reply, service.getState());
  });

  app.post("/api/updates/apply", async (_request, reply) => {
    try {
      return sendSuccess(reply, await service.startUpdate(), 202);
    } catch (error) {
      return sendUpdateError(reply, error);
    }
  });
}
