import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerTaxonomyRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/categories", async (_request, reply) => {
    try {
      return sendSuccess(reply, service.listCategories());
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.post("/api/categories", async (request, reply) => {
    try {
      return sendSuccess(
        reply,
        service.upsertCategory(request.body as Parameters<typeof service.upsertCategory>[0]),
        201
      );
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.get("/api/tags", async (_request, reply) => {
    try {
      return sendSuccess(reply, service.listTags());
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.post("/api/tags", async (request, reply) => {
    try {
      return sendSuccess(
        reply,
        service.upsertTag(request.body as Parameters<typeof service.upsertTag>[0]),
        201
      );
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
