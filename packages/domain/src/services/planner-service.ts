import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  assertDateKey,
  assertScopeKey,
  getIsoWeekKey,
  getMonthDateRange,
  getMonthKey,
  getWeekDateRange,
  getYearDateRange,
  getYearKey
} from "../../../shared/src/date/scope";
import {
  ensureMinuteRange,
  formatMinutesToTime,
  parseTimeToMinutes
} from "../../../shared/src/date/time";
import type {
  AppSettingRecord,
  CategoryRecord,
  ExportData,
  GoalRecord,
  ImportBatchRecord,
  ImportFailure,
  ImportRecordRecord,
  ImportResult,
  ReflectionRecord,
  ScheduleEventRecord,
  TagRecord,
  TodoRecord
} from "../../../shared/src/types";
import {
  categorySchema,
  eventCreateSchema,
  eventUpdateSchema,
  goalCreateSchema,
  goalUpdateSchema,
  importOptionsSchema,
  importPayloadSchema,
  reflectionSchema,
  settingsUpdateSchema,
  tagSchema,
  todoCreateSchema,
  todoUpdateSchema
} from "../../../shared/src/validation/planner";
import { planningConfig } from "../../../shared/src/config/planning";
import { PlannerRepository } from "../../../database/src/planner-repository";
import { resolveDatabasePath } from "../../../database/src/sqlite";
import { NotFoundError, ScheduleConflictError, ValidationAppError } from "../errors";
import { createId } from "../id";

type EventCreateInput = z.input<typeof eventCreateSchema>;
type EventUpdateInput = z.input<typeof eventUpdateSchema>;
type TodoCreateInput = z.input<typeof todoCreateSchema>;
type TodoUpdateInput = z.input<typeof todoUpdateSchema>;
type GoalCreateInput = z.input<typeof goalCreateSchema>;
type GoalUpdateInput = z.input<typeof goalUpdateSchema>;
type ReflectionInput = z.input<typeof reflectionSchema>;
type CategoryInput = z.input<typeof categorySchema>;
type TagInput = z.input<typeof tagSchema>;
type SettingsUpdateInput = z.input<typeof settingsUpdateSchema>;
type ImportPayloadInput = z.input<typeof importPayloadSchema>;
type ImportOptionsInput = z.input<typeof importOptionsSchema>;
type ImportedEntityType = ImportRecordRecord["entityType"];

class DryRunRollback extends Error {}

type ExportRecordLike = {
  id?: string;
  [key: string]: unknown;
};

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function nowIso(): string {
  return new Date().toISOString();
}

function parseSchema<T extends z.ZodTypeAny>(schema: T, input: unknown): z.output<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationAppError("Invalid input.", {
      issues: parsed.error.issues
    });
  }

  return parsed.data;
}

function appErrorToFailure(
  entityType: ImportedEntityType,
  index: number,
  externalId: string | null,
  error: unknown
): ImportFailure {
  if (error instanceof ScheduleConflictError || error instanceof ValidationAppError) {
    return {
      entityType,
      index,
      externalId,
      code: error.code,
      message: error.message,
      details: error.details
    };
  }

  return {
    entityType,
    index,
    externalId,
    code: "IMPORT_RECORD_FAILED",
    message: error instanceof Error ? error.message : "Import record failed."
  };
}

function normalizeImportPayload(input: ImportPayloadInput): ImportPayloadInput {
  return {
    ...input,
    events: (input.events ?? []).map((event) => {
      const record = event as ExportRecordLike;
      return {
        ...event,
        externalId: event.externalId ?? (typeof record.id === "string" ? record.id : undefined),
        description: optionalString(record.description),
        categoryId: optionalString(record.categoryId),
        location: optionalString(record.location),
        color: optionalString(record.color),
        start:
          event.start ??
          (typeof record.startMinute === "number" ? formatMinutesToTime(record.startMinute) : undefined),
        end:
          event.end ??
          (typeof record.endMinute === "number" ? formatMinutesToTime(record.endMinute) : undefined)
      };
    }),
    todos: (input.todos ?? []).map((todo) => {
      const record = todo as ExportRecordLike;
      return {
        ...todo,
        externalId: todo.externalId ?? (typeof record.id === "string" ? record.id : undefined),
        description: optionalString(record.description),
        categoryId: optionalString(record.categoryId),
        dueTime:
          todo.dueTime ??
          (typeof record.dueMinute === "number" ? formatMinutesToTime(record.dueMinute) : undefined)
      };
    }),
    goals: (input.goals ?? []).map((goal) => {
      const record = goal as ExportRecordLike;
      return {
        ...goal,
        externalId: goal.externalId ?? (typeof record.id === "string" ? record.id : undefined),
        description: optionalString(record.description)
      };
    }),
    reflections: (input.reflections ?? []).map((reflection) => {
      const record = reflection as ExportRecordLike;
      return {
        ...reflection,
        externalId: reflection.externalId ?? (typeof record.id === "string" ? record.id : undefined)
      };
    })
  };
}

export class PlannerService {
  constructor(private readonly repository: PlannerRepository) {}

  private createEventRecord(input: EventCreateInput): ScheduleEventRecord {
    const parsed = parseSchema(eventCreateSchema, input);
    assertDateKey(parsed.date);
    ensureMinuteRange(parsed.startMinute, parsed.endMinute);

    const conflict = this.repository.findEventConflict(
      parsed.date,
      parsed.startMinute,
      parsed.endMinute
    );

    if (conflict) {
      throw new ScheduleConflictError(conflict.id);
    }

    const timestamp = nowIso();
    return this.repository.createEvent({
      id: createId("evt"),
      title: parsed.title,
      date: parsed.date,
      startMinute: parsed.startMinute,
      endMinute: parsed.endMinute,
      description: parsed.description ?? null,
      categoryId: parsed.categoryId ?? null,
      location: parsed.location ?? null,
      color: parsed.color ?? null,
      status: parsed.status ?? "PLANNED",
      createdAt: timestamp,
      updatedAt: timestamp
    });
  }

  createEvent(input: EventCreateInput): ScheduleEventRecord {
    return this.repository.runImmediateTransaction(() => this.createEventRecord(input));
  }

  listEvents(date: string): ScheduleEventRecord[] {
    return this.repository.listEventsByDate(assertDateKey(date));
  }

  getEvent(id: string): ScheduleEventRecord {
    const event = this.repository.getEvent(id);
    if (!event) {
      throw new NotFoundError("Event", id);
    }
    return event;
  }

  updateEvent(id: string, input: EventUpdateInput): ScheduleEventRecord {
    const existing = this.getEvent(id);
    const parsed = parseSchema(eventUpdateSchema, input);
    const startMinute =
      parsed.start !== undefined ? parseTimeToMinutes(parsed.start) : existing.startMinute;
    const endMinute = parsed.end !== undefined ? parseTimeToMinutes(parsed.end) : existing.endMinute;
    const date = parsed.date ?? existing.date;
    ensureMinuteRange(startMinute, endMinute);
    assertDateKey(date);

    return this.repository.runImmediateTransaction(() => {
      const conflict = this.repository.findEventConflict(date, startMinute, endMinute, id);
      if (conflict) {
        throw new ScheduleConflictError(conflict.id);
      }

      return this.repository.updateEvent({
        ...existing,
        title: parsed.title ?? existing.title,
        date,
        startMinute,
        endMinute,
        description: parsed.description ?? existing.description,
        categoryId: parsed.categoryId ?? existing.categoryId,
        location: parsed.location ?? existing.location,
        color: parsed.color ?? existing.color,
        status: parsed.status ?? existing.status,
        updatedAt: nowIso()
      });
    });
  }

  deleteEvent(id: string): void {
    if (!this.repository.deleteEvent(id)) {
      throw new NotFoundError("Event", id);
    }
  }

  private createTodoRecord(input: TodoCreateInput): TodoRecord {
    const parsed = parseSchema(todoCreateSchema, input);
    const timestamp = nowIso();
    return this.repository.createTodo({
      id: createId("todo"),
      title: parsed.title,
      date: assertDateKey(parsed.date),
      description: parsed.description ?? null,
      priority: parsed.priority ?? "MEDIUM",
      dueMinute: parsed.dueTime ? parseTimeToMinutes(parsed.dueTime) : null,
      status: parsed.status ?? "OPEN",
      sortOrder: 0,
      categoryId: parsed.categoryId ?? null,
      createdAt: timestamp,
      updatedAt: timestamp
    });
  }

  createTodo(input: TodoCreateInput): TodoRecord {
    return this.createTodoRecord(input);
  }

  listTodos(date: string): TodoRecord[] {
    return this.repository.listTodosByDate(assertDateKey(date));
  }

  getTodo(id: string): TodoRecord {
    const todo = this.repository.getTodo(id);
    if (!todo) {
      throw new NotFoundError("Todo", id);
    }
    return todo;
  }

  updateTodo(id: string, input: TodoUpdateInput): TodoRecord {
    const existing = this.getTodo(id);
    const parsed = parseSchema(todoUpdateSchema, input);
    return this.repository.updateTodo({
      ...existing,
      title: parsed.title ?? existing.title,
      date: parsed.date ? assertDateKey(parsed.date) : existing.date,
      description: parsed.description ?? existing.description,
      priority: parsed.priority ?? existing.priority,
      dueMinute: parsed.dueTime ? parseTimeToMinutes(parsed.dueTime) : existing.dueMinute,
      status: parsed.status ?? existing.status,
      sortOrder: parsed.sortOrder ?? existing.sortOrder,
      categoryId: parsed.categoryId ?? existing.categoryId,
      updatedAt: nowIso()
    });
  }

  deleteTodo(id: string): void {
    if (!this.repository.deleteTodo(id)) {
      throw new NotFoundError("Todo", id);
    }
  }

  private createGoalRecord(input: GoalCreateInput): GoalRecord {
    const parsed = parseSchema(goalCreateSchema, input);
    const timestamp = nowIso();
    return this.repository.createGoal({
      id: createId("goal"),
      scopeType: parsed.scopeType,
      scopeKey: assertScopeKey(parsed.scopeType, parsed.scopeKey),
      title: parsed.title,
      description: parsed.description ?? null,
      status: parsed.status ?? "OPEN",
      sortOrder: parsed.sortOrder ?? 0,
      createdAt: timestamp,
      updatedAt: timestamp
    });
  }

  createGoal(input: GoalCreateInput): GoalRecord {
    return this.createGoalRecord(input);
  }

  listGoals(scopeType: GoalRecord["scopeType"], scopeKey: string): GoalRecord[] {
    return this.repository.listGoals(scopeType, assertScopeKey(scopeType, scopeKey));
  }

  getGoal(id: string): GoalRecord {
    const goal = this.repository.getGoal(id);
    if (!goal) {
      throw new NotFoundError("Goal", id);
    }
    return goal;
  }

  updateGoal(id: string, input: GoalUpdateInput): GoalRecord {
    const existing = this.getGoal(id);
    const parsed = parseSchema(goalUpdateSchema, input);
    const scopeType = parsed.scopeType ?? existing.scopeType;
    const scopeKey = parsed.scopeKey ? assertScopeKey(scopeType, parsed.scopeKey) : existing.scopeKey;
    return this.repository.updateGoal({
      ...existing,
      scopeType,
      scopeKey,
      title: parsed.title ?? existing.title,
      description: parsed.description ?? existing.description,
      status: parsed.status ?? existing.status,
      sortOrder: parsed.sortOrder ?? existing.sortOrder,
      updatedAt: nowIso()
    });
  }

  deleteGoal(id: string): void {
    if (!this.repository.deleteGoal(id)) {
      throw new NotFoundError("Goal", id);
    }
  }

  private setReflectionRecord(input: ReflectionInput): ReflectionRecord {
    const parsed = parseSchema(reflectionSchema, input);
    const scopeKey = assertScopeKey(parsed.scopeType, parsed.scopeKey);
    const timestamp = nowIso();
    const existing = this.repository.getReflection(parsed.scopeType, scopeKey);
    return this.repository.upsertReflection({
      id: existing?.id ?? createId("refl"),
      scopeType: parsed.scopeType,
      scopeKey,
      content: parsed.content,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp
    });
  }

  setReflection(input: ReflectionInput): ReflectionRecord {
    return this.setReflectionRecord(input);
  }

  getReflection(scopeType: ReflectionRecord["scopeType"], scopeKey: string) {
    return this.repository.getReflection(scopeType, assertScopeKey(scopeType, scopeKey));
  }

  clearReflection(scopeType: ReflectionRecord["scopeType"], scopeKey: string): void {
    this.repository.clearReflection(scopeType, assertScopeKey(scopeType, scopeKey));
  }

  getDayPlan(date: string) {
    const validDate = assertDateKey(date);
    const events = this.listEvents(validDate);
    const todos = this.listTodos(validDate);
    const dailyGoals = this.listGoals("DAILY", validDate);
    const reflection = this.getReflection("DAILY", validDate);

    return {
      date: validDate,
      scopeKeys: {
        week: getIsoWeekKey(validDate),
        month: getMonthKey(validDate),
        year: getYearKey(validDate)
      },
      events,
      todos,
      goals: dailyGoals,
      reflection,
      stats: {
        eventCount: events.length,
        completedEventCount: events.filter((event) => event.status === "DONE").length,
        todoCount: todos.length,
        completedTodoCount: todos.filter((todo) => todo.status === "DONE").length
      }
    };
  }

  getWeekPlan(weekKey: string) {
    const validWeekKey = assertScopeKey("WEEKLY", weekKey);
    const { start, end } = getWeekDateRange(validWeekKey);
    const events = this.repository.listEventsByDateRange(start, end);
    const todos = this.repository.listTodosByDateRange(start, end);
    const goals = this.listGoals("WEEKLY", validWeekKey);
    const reflection = this.getReflection("WEEKLY", validWeekKey);

    return {
      scopeType: "WEEKLY" as const,
      scopeKey: validWeekKey,
      startDate: start,
      endDate: end,
      events,
      todos,
      goals,
      reflection,
      stats: {
        eventCount: events.length,
        completedEventCount: events.filter((event) => event.status === "DONE").length,
        todoCount: todos.length,
        completedTodoCount: todos.filter((todo) => todo.status === "DONE").length
      }
    };
  }

  getMonthPlan(monthKey: string) {
    const validMonthKey = assertScopeKey("MONTHLY", monthKey);
    const { start, end } = getMonthDateRange(validMonthKey);
    const events = this.repository.listEventsByDateRange(start, end);
    const todos = this.repository.listTodosByDateRange(start, end);
    const goals = this.listGoals("MONTHLY", validMonthKey);
    const reflection = this.getReflection("MONTHLY", validMonthKey);

    return {
      scopeType: "MONTHLY" as const,
      scopeKey: validMonthKey,
      startDate: start,
      endDate: end,
      events,
      todos,
      goals,
      reflection,
      stats: {
        eventCount: events.length,
        completedEventCount: events.filter((event) => event.status === "DONE").length,
        todoCount: todos.length,
        completedTodoCount: todos.filter((todo) => todo.status === "DONE").length
      }
    };
  }

  getYearPlan(yearKey: string) {
    const validYearKey = assertScopeKey("YEARLY", yearKey);
    const { start, end } = getYearDateRange(validYearKey);
    const events = this.repository.listEventsByDateRange(start, end);
    const todos = this.repository.listTodosByDateRange(start, end);
    const goals = this.listGoals("YEARLY", validYearKey);
    const reflection = this.getReflection("YEARLY", validYearKey);

    return {
      scopeType: "YEARLY" as const,
      scopeKey: validYearKey,
      startDate: start,
      endDate: end,
      events,
      todos,
      goals,
      reflection,
      stats: {
        eventCount: events.length,
        completedEventCount: events.filter((event) => event.status === "DONE").length,
        todoCount: todos.length,
        completedTodoCount: todos.filter((todo) => todo.status === "DONE").length
      }
    };
  }

  upsertCategory(input: CategoryInput): CategoryRecord {
    const parsed = parseSchema(categorySchema, input);
    const timestamp = nowIso();
    return this.repository.upsertCategory({
      id: createId("cat"),
      name: parsed.name,
      color: parsed.color ?? null,
      createdAt: timestamp,
      updatedAt: timestamp
    });
  }

  listCategories(): CategoryRecord[] {
    return this.repository.listCategories();
  }

  upsertTag(input: TagInput): TagRecord {
    const parsed = parseSchema(tagSchema, input);
    const timestamp = nowIso();
    return this.repository.upsertTag({
      id: createId("tag"),
      name: parsed.name,
      color: parsed.color ?? null,
      createdAt: timestamp,
      updatedAt: timestamp
    });
  }

  listTags(): TagRecord[] {
    return this.repository.listTags();
  }

  getSettings(): AppSettingRecord {
    const existing = this.repository.getSettings();
    if (existing) {
      return existing;
    }

    const timestamp = nowIso();
    return this.repository.upsertSettings({
      id: "default",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      weekStartsOn: planningConfig.weekStartsOn,
      timeGridStartMinute: planningConfig.timeGridStartMinute,
      timeGridEndMinute: planningConfig.timeGridEndMinute,
      timeSlotIntervalMinute: planningConfig.timeSlotIntervalMinute,
      locale: "en-US",
      allowLanAccess: false,
      createdAt: timestamp,
      updatedAt: timestamp
    });
  }

  updateSettings(input: SettingsUpdateInput): AppSettingRecord {
    const parsed = parseSchema(settingsUpdateSchema, input);
    const existing = this.getSettings();
    const next: AppSettingRecord = {
      ...existing,
      ...parsed,
      updatedAt: nowIso()
    };

    if (next.timeGridStartMinute >= next.timeGridEndMinute) {
      throw new ValidationAppError("Time grid start must be earlier than time grid end.");
    }

    return this.repository.upsertSettings(next);
  }

  exportData(): ExportData {
    return this.repository.exportAll(nowIso());
  }

  importData(input: ImportPayloadInput, optionInput: ImportOptionsInput = {}): ImportResult {
    const payload = parseSchema(importPayloadSchema, normalizeImportPayload(input));
    const options = parseSchema(importOptionsSchema, optionInput);
    const mode: ImportBatchRecord["mode"] = options.dryRun
      ? "DRY_RUN"
      : options.continueOnError
        ? "CONTINUE_ON_ERROR"
        : "ATOMIC";
    const source = options.source ?? payload.source ?? "cli";
    const batchId = options.dryRun ? null : createId("batch");
    const batchTimestamp = nowIso();
    const failures: ImportFailure[] = [];
    const seenExternalIds = new Set<string>();
    let created = 0;
    let skipped = 0;

    const batch: ImportBatchRecord | null = batchId
      ? {
          id: batchId,
          source,
          externalBatchId: payload.externalBatchId ?? null,
          mode,
          status: "PENDING",
          summaryJson: null,
          createdAt: batchTimestamp,
          completedAt: null
        }
      : null;

    const createImportRecord = (
      entityType: ImportedEntityType,
      externalId: string | undefined,
      entityId: string | null,
      status: ImportRecordRecord["status"],
      errorCode: string | null = null,
      errorMessage: string | null = null
    ) => {
      if (!batch || !externalId) {
        return;
      }

      this.repository.createImportRecord({
        id: createId("importrec"),
        batchId: batch.id,
        entityType,
        externalId,
        entityId,
        status,
        errorCode,
        errorMessage
      });
    };

    const processOne = <T extends { externalId?: string }>(
      entityType: ImportedEntityType,
      item: T,
      index: number,
      createEntity: () => { id: string }
    ) => {
      const externalKey = item.externalId ? `${entityType}:${item.externalId}` : null;
      if (externalKey && seenExternalIds.has(externalKey)) {
        throw new ValidationAppError("Duplicate externalId in import payload.", {
          entityType,
          index,
          externalId: item.externalId
        });
      }

      if (externalKey) {
        seenExternalIds.add(externalKey);
      }

      if (item.externalId && this.repository.getImportRecord(entityType, item.externalId)) {
        skipped += 1;
        return;
      }

      const entity = createEntity();
      created += 1;
      createImportRecord(entityType, item.externalId, entity.id, "SUCCEEDED");
    };

    const operations: Array<{
      entityType: ImportedEntityType;
      index: number;
      externalId?: string;
      run: () => void;
    }> = [
      ...payload.events.map((item, index) => ({
        entityType: "event" as const,
        index,
        externalId: item.externalId,
        run: () => processOne("event", item, index, () => this.createEventRecord(item))
      })),
      ...payload.todos.map((item, index) => ({
        entityType: "todo" as const,
        index,
        externalId: item.externalId,
        run: () => processOne("todo", item, index, () => this.createTodoRecord(item))
      })),
      ...payload.goals.map((item, index) => ({
        entityType: "goal" as const,
        index,
        externalId: item.externalId,
        run: () => processOne("goal", item, index, () => this.createGoalRecord(item))
      })),
      ...payload.reflections.map((item, index) => ({
        entityType: "reflection" as const,
        index,
        externalId: item.externalId,
        run: () => processOne("reflection", item, index, () => this.setReflectionRecord(item))
      }))
    ];

    if (options.continueOnError) {
      if (batch) {
        this.repository.createImportBatch(batch);
      }

      for (const operation of operations) {
        try {
          this.repository.runImmediateTransaction(operation.run);
        } catch (error) {
          const failure = appErrorToFailure(
            operation.entityType,
            operation.index,
            operation.externalId ?? null,
            error
          );
          failures.push(failure);
          createImportRecord(
            operation.entityType,
            operation.externalId,
            null,
            "FAILED",
            failure.code,
            failure.message
          );
        }
      }
    } else {
      try {
        this.repository.runImmediateTransaction(() => {
          if (batch) {
            this.repository.createImportBatch(batch);
          }
          for (const operation of operations) {
            operation.run();
          }
          if (options.dryRun) {
            throw new DryRunRollback();
          }
        });
      } catch (error) {
        if (!(error instanceof DryRunRollback)) {
          const failedOperation = operations.find((operation) => operation.externalId) ?? operations[0];
          failures.push(
            appErrorToFailure(
              failedOperation?.entityType ?? "event",
              failedOperation?.index ?? 0,
              failedOperation?.externalId ?? null,
              error
            )
          );
          created = 0;
          skipped = 0;
        }
      }
    }

    const result: ImportResult = {
      dryRun: options.dryRun,
      atomic: options.atomic,
      continueOnError: options.continueOnError,
      batchId,
      summary: {
        created,
        skipped,
        failed: failures.length
      },
      failures
    };

    if (batch && !options.dryRun) {
      const completedBatch: ImportBatchRecord = {
        ...batch,
        status: failures.length > 0 ? (created > 0 ? "PARTIAL" : "FAILED") : "SUCCEEDED",
        summaryJson: JSON.stringify(result.summary),
        completedAt: nowIso()
      };

      try {
        this.repository.updateImportBatch(completedBatch);
      } catch {
        this.repository.createImportBatch(completedBatch);
      }
    }

    return result;
  }

  exportDataToFile(filePath: string): { path: string; data: ExportData } {
    const data = this.exportData();
    const absolutePath = path.resolve(process.cwd(), filePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, `${JSON.stringify(data, null, 2)}\n`);
    return {
      path: absolutePath,
      data
    };
  }

  backupDatabase(outputDir = "data/backups"): { path: string } {
    const databasePath = resolveDatabasePath(process.env.DATABASE_URL || "./data/schedule-manager.db");
    const absoluteOutputDir = path.resolve(process.cwd(), outputDir);
    fs.mkdirSync(absoluteOutputDir, { recursive: true });
    const timestamp = nowIso().replace(/[:.]/g, "-");
    const backupPath = path.join(absoluteOutputDir, `schedule-manager-${timestamp}.db`);
    this.repository.checkpointWal();
    fs.copyFileSync(databasePath, backupPath);
    return { path: backupPath };
  }
}
