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
  categoryId: z.string().optional()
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

export function validateScope(scopeType: z.infer<typeof scopeTypeSchema>, scopeKey: string): string {
  return assertScopeKey(scopeType, scopeKey);
}
