import type { ScopeType } from "../../shared/src/date/scope";
import type { AppDatabase } from "./types";
import type {
  AppSettingRecord,
  CategoryRecord,
  ExportData,
  GoalRecord,
  ImportBatchRecord,
  ImportRecordRecord,
  ReflectionRecord,
  ScheduleEventRecord,
  TagRecord,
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

type CategoryRow = {
  id: string;
  name: string;
  color: string | null;
  created_at: string;
  updated_at: string;
};

type TagRow = {
  id: string;
  name: string;
  color: string | null;
  created_at: string;
  updated_at: string;
};

type SettingRow = {
  id: string;
  timezone: string;
  week_starts_on: number;
  time_grid_start_minute: number;
  time_grid_end_minute: number;
  time_slot_interval_minute: number;
  locale: string;
  allow_lan_access: number;
  created_at: string;
  updated_at: string;
};

type ImportBatchRow = {
  id: string;
  source: string;
  external_batch_id: string | null;
  mode: ImportBatchRecord["mode"];
  status: ImportBatchRecord["status"];
  summary_json: string | null;
  created_at: string;
  completed_at: string | null;
};

type ImportRecordRow = {
  id: string;
  batch_id: string;
  entity_type: ImportRecordRecord["entityType"];
  external_id: string;
  entity_id: string | null;
  status: ImportRecordRecord["status"];
  error_code: string | null;
  error_message: string | null;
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

function mapCategory(row: CategoryRow): CategoryRecord {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapTag(row: TagRow): TagRecord {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapSetting(row: SettingRow): AppSettingRecord {
  return {
    id: row.id,
    timezone: row.timezone,
    weekStartsOn: row.week_starts_on,
    timeGridStartMinute: row.time_grid_start_minute,
    timeGridEndMinute: row.time_grid_end_minute,
    timeSlotIntervalMinute: row.time_slot_interval_minute,
    locale: row.locale,
    allowLanAccess: row.allow_lan_access === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapImportBatch(row: ImportBatchRow): ImportBatchRecord {
  return {
    id: row.id,
    source: row.source,
    externalBatchId: row.external_batch_id,
    mode: row.mode,
    status: row.status,
    summaryJson: row.summary_json,
    createdAt: row.created_at,
    completedAt: row.completed_at
  };
}

function mapImportRecord(row: ImportRecordRow): ImportRecordRecord {
  return {
    id: row.id,
    batchId: row.batch_id,
    entityType: row.entity_type,
    externalId: row.external_id,
    entityId: row.entity_id,
    status: row.status,
    errorCode: row.error_code,
    errorMessage: row.error_message
  };
}

export class PlannerRepository {
  constructor(private readonly db: AppDatabase) {}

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

  upsertCategory(record: CategoryRecord): CategoryRecord {
    this.db
      .prepare(
        `INSERT INTO categories (id, name, color, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(name)
         DO UPDATE SET color = excluded.color, updated_at = excluded.updated_at`
      )
      .run(record.id, record.name, record.color, record.createdAt, record.updatedAt);
    return this.getCategoryByName(record.name) ?? record;
  }

  getCategoryByName(name: string): CategoryRecord | null {
    const row = this.db.prepare(`SELECT * FROM categories WHERE name = ?`).get(name) as
      | CategoryRow
      | undefined;
    return row ? mapCategory(row) : null;
  }

  listCategories(): CategoryRecord[] {
    const rows = this.db.prepare(`SELECT * FROM categories ORDER BY name ASC`).all() as CategoryRow[];
    return rows.map(mapCategory);
  }

  upsertTag(record: TagRecord): TagRecord {
    this.db
      .prepare(
        `INSERT INTO tags (id, name, color, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(name)
         DO UPDATE SET color = excluded.color, updated_at = excluded.updated_at`
      )
      .run(record.id, record.name, record.color, record.createdAt, record.updatedAt);
    return this.getTagByName(record.name) ?? record;
  }

  getTagByName(name: string): TagRecord | null {
    const row = this.db.prepare(`SELECT * FROM tags WHERE name = ?`).get(name) as TagRow | undefined;
    return row ? mapTag(row) : null;
  }

  listTags(): TagRecord[] {
    const rows = this.db.prepare(`SELECT * FROM tags ORDER BY name ASC`).all() as TagRow[];
    return rows.map(mapTag);
  }

  getSettings(): AppSettingRecord | null {
    const row = this.db.prepare(`SELECT * FROM app_settings WHERE id = 'default'`).get() as
      | SettingRow
      | undefined;
    return row ? mapSetting(row) : null;
  }

  upsertSettings(record: AppSettingRecord): AppSettingRecord {
    this.db
      .prepare(
        `INSERT INTO app_settings (
          id, timezone, week_starts_on, time_grid_start_minute, time_grid_end_minute,
          time_slot_interval_minute, locale, allow_lan_access, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id)
        DO UPDATE SET
          timezone = excluded.timezone,
          week_starts_on = excluded.week_starts_on,
          time_grid_start_minute = excluded.time_grid_start_minute,
          time_grid_end_minute = excluded.time_grid_end_minute,
          time_slot_interval_minute = excluded.time_slot_interval_minute,
          locale = excluded.locale,
          allow_lan_access = excluded.allow_lan_access,
          updated_at = excluded.updated_at`
      )
      .run(
        record.id,
        record.timezone,
        record.weekStartsOn,
        record.timeGridStartMinute,
        record.timeGridEndMinute,
        record.timeSlotIntervalMinute,
        record.locale,
        record.allowLanAccess ? 1 : 0,
        record.createdAt,
        record.updatedAt
      );
    return this.getSettings() ?? record;
  }

  exportAll(exportedAt: string): ExportData {
    return {
      version: "1.0",
      exportedAt,
      events: (this.db.prepare(`SELECT * FROM schedule_events ORDER BY date ASC, start_minute ASC`).all() as EventRow[]).map(mapEvent),
      todos: (this.db.prepare(`SELECT * FROM todos ORDER BY date ASC, sort_order ASC`).all() as TodoRow[]).map(mapTodo),
      goals: (this.db.prepare(`SELECT * FROM goals ORDER BY scope_type ASC, scope_key ASC, sort_order ASC`).all() as GoalRow[]).map(mapGoal),
      reflections: (this.db.prepare(`SELECT * FROM reflections ORDER BY scope_type ASC, scope_key ASC`).all() as ReflectionRow[]).map(mapReflection),
      categories: this.listCategories(),
      tags: this.listTags(),
      settings: this.getSettings() ?? this.upsertSettings({
        id: "default",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        weekStartsOn: 1,
        timeGridStartMinute: 360,
        timeGridEndMinute: 1320,
        timeSlotIntervalMinute: 15,
        locale: "en-US",
        allowLanAccess: false,
        createdAt: exportedAt,
        updatedAt: exportedAt
      })
    };
  }

  createImportBatch(record: ImportBatchRecord): ImportBatchRecord {
    this.db
      .prepare(
        `INSERT INTO import_batches (
          id, source, external_batch_id, mode, status, summary_json, created_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.source,
        record.externalBatchId,
        record.mode,
        record.status,
        record.summaryJson,
        record.createdAt,
        record.completedAt
      );
    return record;
  }

  updateImportBatch(record: ImportBatchRecord): ImportBatchRecord {
    this.db
      .prepare(
        `UPDATE import_batches
         SET status = ?, summary_json = ?, completed_at = ?
         WHERE id = ?`
      )
      .run(record.status, record.summaryJson, record.completedAt, record.id);
    return record;
  }

  createImportRecord(record: ImportRecordRecord): ImportRecordRecord {
    this.db
      .prepare(
        `INSERT INTO import_records (
          id, batch_id, entity_type, external_id, entity_id, status, error_code, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.batchId,
        record.entityType,
        record.externalId,
        record.entityId,
        record.status,
        record.errorCode,
        record.errorMessage
      );
    return record;
  }

  getImportRecord(entityType: ImportRecordRecord["entityType"], externalId: string) {
    const row = this.db
      .prepare(
        `SELECT * FROM import_records
         WHERE entity_type = ? AND external_id = ? AND status = 'SUCCEEDED'`
      )
      .get(entityType, externalId) as ImportRecordRow | undefined;
    return row ? mapImportRecord(row) : null;
  }

  listImportBatches(): ImportBatchRecord[] {
    const rows = this.db
      .prepare(`SELECT * FROM import_batches ORDER BY created_at DESC`)
      .all() as ImportBatchRow[];
    return rows.map(mapImportBatch);
  }

  checkpointWal(): void {
    this.db.exec("PRAGMA wal_checkpoint(FULL)");
  }
}
