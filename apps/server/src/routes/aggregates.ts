import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerAggregateRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.get("/api/day/:date", async (request, reply) => {
    try {
      const { date } = request.params as { date: string };
      return sendSuccess(reply, service.getDayPlan(date));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.get("/api/week/:weekKey", async (request, reply) => {
    try {
      const { weekKey } = request.params as { weekKey: string };
      return sendSuccess(reply, service.getWeekPlan(weekKey));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.get("/api/month/:monthKey", async (request, reply) => {
    try {
      const { monthKey } = request.params as { monthKey: string };
      return sendSuccess(reply, service.getMonthPlan(monthKey));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });

  app.get("/api/year/:year", async (request, reply) => {
    try {
      const { year } = request.params as { year: string };
      return sendSuccess(reply, service.getYearPlan(year));
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
