import type { FastifyReply } from "fastify";
import { AppError, NotFoundError, ScheduleConflictError, ValidationAppError } from "../../../../packages/domain/src/errors";
import { createErrorEnvelope, createSuccessEnvelope } from "../../../../packages/shared/src/api/envelope";

export function sendSuccess<T>(reply: FastifyReply, data: T, statusCode = 200) {
  return reply.status(statusCode).send(createSuccessEnvelope(data));
}

export function sendAppError(reply: FastifyReply, error: unknown) {
  if (error instanceof ScheduleConflictError) {
    return reply.status(409).send(createErrorEnvelope(error.code, error.message, error.details));
  }

  if (error instanceof NotFoundError) {
    return reply.status(404).send(createErrorEnvelope(error.code, error.message, error.details));
  }

  if (error instanceof ValidationAppError) {
    return reply.status(400).send(createErrorEnvelope(error.code, error.message, error.details));
  }

  if (error instanceof AppError) {
    return reply.status(400).send(createErrorEnvelope(error.code, error.message, error.details));
  }

  return reply
    .status(500)
    .send(createErrorEnvelope("INTERNAL_ERROR", "An unexpected server error occurred."));
}
