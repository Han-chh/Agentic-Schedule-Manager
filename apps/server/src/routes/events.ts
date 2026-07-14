import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerEventRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/events", async (request, reply) => {
    try {
      const date = String((request.query as { date?: string }).date ?? "");
      return sendSuccess(reply, service.listEvents(date));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.get("/api/events/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      return sendSuccess(reply, service.getEvent(id));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.post("/api/events", async (request, reply) => {
    try {
      return sendSuccess(reply, service.createEvent(request.body as Parameters<typeof service.createEvent>[0]), 201);
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.patch("/api/events/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      return sendSuccess(reply, service.updateEvent(id, request.body as Parameters<typeof service.updateEvent>[1]));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.delete("/api/events/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      service.deleteEvent(id);
      return sendSuccess(reply, { id, deleted: true });
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
