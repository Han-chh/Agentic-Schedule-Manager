import type Database from "better-sqlite3";
import type { ScopeType } from "../../shared/src/date/scope";
import type {
  GoalRecord,
  ReflectionRecord,
  ScheduleEventRecord,
  TodoRecord
} from "../../shared/src/types";

type EventRow = {
  id: string;
  title: string;
  date: string;
  start_minute: number;
  end_minute: number;
  description: string | null;
  category_id: string | null;
  location: string | null;
  color: string | null;
  status: ScheduleEventRecord["status"];
  created_at: string;
  updated_at: string;
};

type TodoRow = {
  id: string;
  title: string;
  date: string;
  description: string | null;
  priority: TodoRecord["priority"];
  due_minute: number | null;
  status: TodoRecord["status"];
  sort_order: number;
  category_id: string | null;
  created_at: string;
  updated_at: string;
};

type GoalRow = {
  id: string;
  scope_type: ScopeType;
  scope_key: string;
  title: string;
  description: string | null;
  status: GoalRecord["status"];
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type ReflectionRow = {
  id: string;
  scope_type: ScopeType;
  scope_key: string;
  content: string;
  created_at: string;
  updated_at: string;
};

function mapEvent(row: EventRow): ScheduleEventRecord {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    startMinute: row.start_minute,
    endMinute: row.end_minute,
    description: row.description,
    categoryId: row.category_id,
    location: row.location,
    color: row.color,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapTodo(row: TodoRow): TodoRecord {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    description: row.description,
    priority: row.priority,
    dueMinute: row.due_minute,
    status: row.status,
    sortOrder: row.sort_order,
    categoryId: row.category_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapGoal(row: GoalRow): GoalRecord {
  return {
    id: row.id,
    scopeType: row.scope_type,
    scopeKey: row.scope_key,
    title: row.title,
    description: row.description,
    status: row.status,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapReflection(row: ReflectionRow): ReflectionRecord {
  return {
    id: row.id,
    scopeType: row.scope_type,
    scopeKey: row.scope_key,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class PlannerRepository {
  constructor(private readonly db: Database.Database) {}

  runImmediateTransaction<T>(callback: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = callback();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  findEventConflict(date: string, startMinute: number, endMinute: number, excludedEventId?: string) {
    const row = this.db
      .prepare(
        `SELECT *
         FROM schedule_events
         WHERE date = ?
           AND start_minute < ?
           AND end_minute > ?
           AND (? IS NULL OR id != ?)
         LIMIT 1`
      )
      .get(date, endMinute, startMinute, excludedEventId ?? null, excludedEventId ?? null) as
      | EventRow
      | undefined;

    return row ? mapEvent(row) : null;
  }

  createEvent(record: ScheduleEventRecord): ScheduleEventRecord {
    this.db
      .prepare(
        `INSERT INTO schedule_events (
          id, title, date, start_minute, end_minute, description, category_id,
          location, color, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.title,
        record.date,
        record.startMinute,
        record.endMinute,
        record.description,
        record.categoryId,
        record.location,
        record.color,
        record.status,
        record.createdAt,
        record.updatedAt
      );
    return record;
  }

  listEventsByDate(date: string): ScheduleEventRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM schedule_events WHERE date = ? ORDER BY start_minute ASC, end_minute ASC`)
      .all(date) as EventRow[];
    return rows.map(mapEvent);
  }

  listEventsByDateRange(startDate: string, endDate: string): ScheduleEventRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM schedule_events WHERE date >= ? AND date <= ? ORDER BY date ASC, start_minute ASC`
      )
      .all(startDate, endDate) as EventRow[];
    return rows.map(mapEvent);
  }

  getEvent(id: string): ScheduleEventRecord | null {
    const row = this.db.prepare(`SELECT * FROM schedule_events WHERE id = ?`).get(id) as
      | EventRow
      | undefined;
    return row ? mapEvent(row) : null;
  }

  updateEvent(record: ScheduleEventRecord): ScheduleEventRecord {
    this.db
      .prepare(
        `UPDATE schedule_events
         SET title = ?, date = ?, start_minute = ?, end_minute = ?, description = ?,
             category_id = ?, location = ?, color = ?, status = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        record.title,
        record.date,
        record.startMinute,
        record.endMinute,
        record.description,
        record.categoryId,
        record.location,
        record.color,
        record.status,
        record.updatedAt,
        record.id
      );
    return record;
  }

  deleteEvent(id: string): boolean {
    return this.db.prepare(`DELETE FROM schedule_events WHERE id = ?`).run(id).changes > 0;
  }

  createTodo(record: TodoRecord): TodoRecord {
    this.db
      .prepare(
        `INSERT INTO todos (
          id, title, date, description, priority, due_minute, status, sort_order, category_id,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.title,
        record.date,
        record.description,
        record.priority,
        record.dueMinute,
        record.status,
        record.sortOrder,
        record.categoryId,
        record.createdAt,
        record.updatedAt
      );
    return record;
  }

  listTodosByDate(date: string): TodoRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM todos WHERE date = ? ORDER BY sort_order ASC, created_at ASC`)
      .all(date) as TodoRow[];
    return rows.map(mapTodo);
  }

  listTodosByDateRange(startDate: string, endDate: string): TodoRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM todos WHERE date >= ? AND date <= ? ORDER BY date ASC, sort_order ASC`)
      .all(startDate, endDate) as TodoRow[];
    return rows.map(mapTodo);
  }

  getTodo(id: string): TodoRecord | null {
    const row = this.db.prepare(`SELECT * FROM todos WHERE id = ?`).get(id) as TodoRow | undefined;
    return row ? mapTodo(row) : null;
  }

  updateTodo(record: TodoRecord): TodoRecord {
    this.db
      .prepare(
        `UPDATE todos
         SET title = ?, date = ?, description = ?, priority = ?, due_minute = ?, status = ?,
             sort_order = ?, category_id = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        record.title,
        record.date,
        record.description,
        record.priority,
        record.dueMinute,
        record.status,
        record.sortOrder,
        record.categoryId,
        record.updatedAt,
        record.id
      );
    return record;
  }

  deleteTodo(id: string): boolean {
    return this.db.prepare(`DELETE FROM todos WHERE id = ?`).run(id).changes > 0;
  }

  createGoal(record: GoalRecord): GoalRecord {
    this.db
      .prepare(
        `INSERT INTO goals (
          id, scope_type, scope_key, title, description, status, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.scopeType,
        record.scopeKey,
        record.title,
        record.description,
        record.status,
        record.sortOrder,
        record.createdAt,
        record.updatedAt
      );
    return record;
  }

  listGoals(scopeType: ScopeType, scopeKey: string): GoalRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM goals WHERE scope_type = ? AND scope_key = ? ORDER BY sort_order ASC, created_at ASC`
      )
      .all(scopeType, scopeKey) as GoalRow[];
    return rows.map(mapGoal);
  }

  getGoal(id: string): GoalRecord | null {
    const row = this.db.prepare(`SELECT * FROM goals WHERE id = ?`).get(id) as GoalRow | undefined;
    return row ? mapGoal(row) : null;
  }

  updateGoal(record: GoalRecord): GoalRecord {
    this.db
      .prepare(
        `UPDATE goals
         SET scope_type = ?, scope_key = ?, title = ?, description = ?, status = ?, sort_order = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        record.scopeType,
        record.scopeKey,
        record.title,
        record.description,
        record.status,
        record.sortOrder,
        record.updatedAt,
        record.id
      );
    return record;
  }

  deleteGoal(id: string): boolean {
    return this.db.prepare(`DELETE FROM goals WHERE id = ?`).run(id).changes > 0;
  }

  getReflection(scopeType: ScopeType, scopeKey: string): ReflectionRecord | null {
    const row = this.db
      .prepare(`SELECT * FROM reflections WHERE scope_type = ? AND scope_key = ?`)
      .get(scopeType, scopeKey) as ReflectionRow | undefined;
    return row ? mapReflection(row) : null;
  }

  upsertReflection(record: ReflectionRecord): ReflectionRecord {
    this.db
      .prepare(
        `INSERT INTO reflections (id, scope_type, scope_key, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(scope_type, scope_key)
         DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at`
      )
      .run(
        record.id,
        record.scopeType,
        record.scopeKey,
        record.content,
        record.createdAt,
        record.updatedAt
      );
    return this.getReflection(record.scopeType, record.scopeKey) ?? record;
  }

  clearReflection(scopeType: ScopeType, scopeKey: string): boolean {
    return (
      this.db
        .prepare(`DELETE FROM reflections WHERE scope_type = ? AND scope_key = ?`)
        .run(scopeType, scopeKey).changes > 0
    );
  }
}
