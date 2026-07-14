import type { FastifyInstance } from "fastify";
import { getPlannerService } from "../services";
import { sendAppError, sendSuccess } from "./helpers";

export function registerImportRoutes(app: FastifyInstance) {
  const service = getPlannerService();

  app.post("/api/import", async (request, reply) => {
    try {
      const query = request.query as {
        dryRun?: string;
        atomic?: string;
        continueOnError?: string;
        source?: string;
      };
      return sendSuccess(
        reply,
        service.importData(request.body as Parameters<typeof service.importData>[0], {
          dryRun: query.dryRun === "true",
          atomic: query.continueOnError === "true" ? false : query.atomic !== "false",
          continueOnError: query.continueOnError === "true",
          source: query.source
        })
      );
    } catch (error) {
      return sendAppError(reply, error);
    }
  });
}
