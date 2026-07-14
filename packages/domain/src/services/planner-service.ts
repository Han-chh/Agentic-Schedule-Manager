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
import { ensureMinuteRange, parseTimeToMinutes } from "../../../shared/src/date/time";
import type {
  AppSettingRecord,
  CategoryRecord,
  ExportData,
  GoalRecord,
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
  reflectionSchema,
  settingsUpdateSchema,
  tagSchema,
  todoCreateSchema,
  todoUpdateSchema
} from "../../../shared/src/validation/planner";
import { planningConfig } from "../../../shared/src/config/planning";
import { PlannerRepository } from "../../../database/src/planner-repository";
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

export class PlannerService {
  constructor(private readonly repository: PlannerRepository) {}

  createEvent(input: EventCreateInput): ScheduleEventRecord {
    const parsed = parseSchema(eventCreateSchema, input);
    assertDateKey(parsed.date);
    ensureMinuteRange(parsed.startMinute, parsed.endMinute);

    return this.repository.runImmediateTransaction(() => {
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
    });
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

  createTodo(input: TodoCreateInput): TodoRecord {
    const parsed = parseSchema(todoCreateSchema, input);
    const timestamp = nowIso();
    return this.repository.createTodo({
      id: createId("todo"),
      title: parsed.title,
      date: assertDateKey(parsed.date),
      description: parsed.description ?? null,
      priority: parsed.priority ?? "MEDIUM",
      dueMinute: parsed.dueTime ? parseTimeToMinutes(parsed.dueTime) : null,
      status: "OPEN",
      sortOrder: 0,
      categoryId: parsed.categoryId ?? null,
      createdAt: timestamp,
      updatedAt: timestamp
    });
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

  createGoal(input: GoalCreateInput): GoalRecord {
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

  listGoals(scopeType: GoalRecord["scopeType"], scopeKey: string): GoalRecord[] {
    return this.repository.listGoals(scopeType, assertScopeKey(scopeType, scopeKey));
  }

  updateGoal(id: string, input: GoalUpdateInput): GoalRecord {
    const existing = this.repository.getGoal(id);
    if (!existing) {
      throw new NotFoundError("Goal", id);
    }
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

  setReflection(input: ReflectionInput): ReflectionRecord {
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
    const completedTodos = todos.filter((todo) => todo.status === "DONE").length;
    const completedEvents = events.filter((event) => event.status === "DONE").length;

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
        completedEventCount: completedEvents,
        todoCount: todos.length,
        completedTodoCount: completedTodos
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
}
