export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
  }
}

export class ScheduleConflictError extends AppError {
  constructor(conflictingEventId: string) {
    super("The requested event overlaps an existing event.", "SCHEDULE_CONFLICT", {
      conflictingEventId
    });
  }
}

export class NotFoundError extends AppError {
  constructor(entityName: string, id: string) {
    super(`${entityName} was not found.`, "NOT_FOUND", {
      entityName,
      id
    });
  }
}

export class ValidationAppError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "VALIDATION_ERROR", details);
  }
}

export class ImportPartialFailureError extends AppError {
  constructor(details?: Record<string, unknown>) {
    super("Import completed with partial failures.", "IMPORT_PARTIAL_FAILURE", details);
  }
}
