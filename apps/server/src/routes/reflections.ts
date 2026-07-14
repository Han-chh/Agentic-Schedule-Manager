import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerReflectionRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/reflections/:scopeType/:scopeKey", async (request, reply) => {
    try {
      const { scopeType, scopeKey } = request.params as {
        scopeType: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
        scopeKey: string;
      };
      return sendSuccess(reply, service.getReflection(scopeType, scopeKey));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.put("/api/reflections/:scopeType/:scopeKey", async (request, reply) => {
    try {
      const { scopeType, scopeKey } = request.params as {
        scopeType: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
        scopeKey: string;
      };
      const body = request.body as { content?: string };
      return sendSuccess(
        reply,
        service.setReflection({
          scopeType,
          scopeKey,
          content: body.content ?? ""
        })
      );
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.delete("/api/reflections/:scopeType/:scopeKey", async (request, reply) => {
    try {
      const { scopeType, scopeKey } = request.params as {
        scopeType: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
        scopeKey: string;
      };
      service.clearReflection(scopeType, scopeKey);
      return sendSuccess(reply, { scopeType, scopeKey, cleared: true });
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
