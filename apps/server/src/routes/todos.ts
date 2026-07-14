import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerTodoRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/todos", async (request, reply) => {
    try {
      const date = String((request.query as { date?: string }).date ?? "");
      return sendSuccess(reply, service.listTodos(date));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.get("/api/todos/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      return sendSuccess(reply, service.getTodo(id));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.post("/api/todos", async (request, reply) => {
    try {
      return sendSuccess(reply, service.createTodo(request.body as Parameters<typeof service.createTodo>[0]), 201);
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.patch("/api/todos/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      return sendSuccess(reply, service.updateTodo(id, request.body as Parameters<typeof service.updateTodo>[1]));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.post("/api/todos/:id/complete", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      return sendSuccess(reply, service.updateTodo(id, { status: "DONE" }));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.delete("/api/todos/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      service.deleteTodo(id);
      return sendSuccess(reply, { id, deleted: true });
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
