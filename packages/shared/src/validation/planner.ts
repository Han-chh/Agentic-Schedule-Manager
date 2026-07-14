import { z } from "zod";
import { assertScopeKey } from "../date/scope";
import { parseTimeToMinutes } from "../date/time";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const scopeTypeSchema = z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]);

const eventCreateInputSchema = z.object({
  title: z.string().min(1).max(200),
  date: dateSchema,
  start: z.string(),
  end: z.string(),
  description: z.string().max(5000).optional(),
  categoryId: z.string().optional(),
  location: z.string().max(255).optional(),
  color: z.string().max(32).optional(),
  status: z.enum(["PLANNED", "DONE", "CANCELLED"]).optional()
});

export const eventCreateSchema = eventCreateInputSchema.transform((value) => ({
  ...value,
  startMinute: parseTimeToMinutes(value.start),
  endMinute: parseTimeToMinutes(value.end)
}));

export const eventUpdateSchema = eventCreateInputSchema.partial();

const todoCreateInputSchema = z.object({
  title: z.string().min(1).max(200),
  date: dateSchema,
  description: z.string().max(5000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueTime: z.string().optional(),
  categoryId: z.string().optional(),
  status: z.enum(["OPEN", "DONE"]).optional()
});

export const todoCreateSchema = todoCreateInputSchema;

export const todoUpdateSchema = todoCreateInputSchema.partial().extend({
  status: z.enum(["OPEN", "DONE"]).optional(),
  sortOrder: z.number().int().nonnegative().optional()
});

export const goalCreateSchema = z.object({
  scopeType: scopeTypeSchema,
  scopeKey: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(["OPEN", "DONE"]).optional(),
  sortOrder: z.number().int().nonnegative().optional()
});

export const goalUpdateSchema = goalCreateSchema.partial();

export const reflectionSchema = z.object({
  scopeType: scopeTypeSchema,
  scopeKey: z.string(),
  content: z.string().max(20000)
});

export const categorySchema = z.object({
  name: z.string().min(1).max(80),
  color: z.string().max(32).optional()
});

export const tagSchema = z.object({
  name: z.string().min(1).max(80),
  color: z.string().max(32).optional()
});

export const settingsUpdateSchema = z.object({
  timezone: z.string().min(1).max(80).optional(),
  weekStartsOn: z.number().int().min(0).max(6).optional(),
  timeGridStartMinute: z.number().int().min(0).max(1439).optional(),
  timeGridEndMinute: z.number().int().min(1).max(1440).optional(),
  timeSlotIntervalMinute: z.number().int().min(5).max(120).optional(),
  locale: z.string().min(2).max(20).optional(),
  allowLanAccess: z.boolean().optional()
});

const importEventSchema = eventCreateInputSchema.extend({
  externalId: z.string().min(1).max(200).optional(),
  source: z.string().max(120).optional()
});

const importTodoSchema = todoCreateInputSchema.extend({
  externalId: z.string().min(1).max(200).optional(),
  source: z.string().max(120).optional()
});

const importGoalSchema = goalCreateSchema.extend({
  externalId: z.string().min(1).max(200).optional(),
  source: z.string().max(120).optional()
});

const importReflectionSchema = reflectionSchema.extend({
  externalId: z.string().min(1).max(200).optional(),
  source: z.string().max(120).optional()
});

export const importPayloadSchema = z.object({
  version: z.literal("1.0"),
  source: z.string().min(1).max(120).optional(),
  externalBatchId: z.string().min(1).max(200).optional(),
  events: z.array(importEventSchema).default([]),
  todos: z.array(importTodoSchema).default([]),
  goals: z.array(importGoalSchema).default([]),
  reflections: z.array(importReflectionSchema).default([])
});

export const importOptionsSchema = z
  .object({
    dryRun: z.boolean().default(false),
    atomic: z.boolean().default(true),
    continueOnError: z.boolean().default(false),
    source: z.string().min(1).max(120).optional()
  })
  .refine((value) => !(value.atomic && value.continueOnError), {
    message: "atomic and continueOnError cannot both be enabled.",
    path: ["continueOnError"]
  });

export function validateScope(scopeType: z.infer<typeof scopeTypeSchema>, scopeKey: string): string {
  return assertScopeKey(scopeType, scopeKey);
}
