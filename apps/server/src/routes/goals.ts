import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerGoalRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/goals", async (request, reply) => {
    try {
      const query = request.query as { scopeType?: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY"; scopeKey?: string };
      return sendSuccess(reply, service.listGoals(query.scopeType ?? "DAILY", String(query.scopeKey ?? "")));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.post("/api/goals", async (request, reply) => {
    try {
      return sendSuccess(reply, service.createGoal(request.body as Parameters<typeof service.createGoal>[0]), 201);
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.patch("/api/goals/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      return sendSuccess(reply, service.updateGoal(id, request.body as Parameters<typeof service.updateGoal>[1]));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.delete("/api/goals/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      service.deleteGoal(id);
      return sendSuccess(reply, { id, deleted: true });
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
