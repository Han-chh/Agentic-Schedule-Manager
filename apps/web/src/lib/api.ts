import type { ApiEnvelope } from "@schedule/shared/api/envelope";
import type { ScopeType } from "@schedule/shared/date/scope";
import type {
  ExportData,
  GoalRecord,
  ImportResult,
  AppSettingRecord,
  ReflectionRecord,
  ScheduleEventRecord,
  TodoRecord,
  UpdateCheckResult,
  UpdateState
} from "@schedule/shared/types";

export type PlanStats = {
  eventCount: number;
  completedEventCount: number;
  todoCount: number;
  completedTodoCount: number;
};

export type DayPlan = {
  date: string;
  scopeKeys: {
    week: string;
    month: string;
    year: string;
  };
  events: ScheduleEventRecord[];
  todos: TodoRecord[];
  goals: GoalRecord[];
  reflection: ReflectionRecord | null;
  stats: PlanStats;
};

export type ScopePlan = {
  scopeType: ScopeType;
  scopeKey: string;
  startDate: string;
  endDate: string;
  events: ScheduleEventRecord[];
  todos: TodoRecord[];
  goals: GoalRecord[];
  reflection: ReflectionRecord | null;
  stats: PlanStats;
};

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
};

export type EventPayload = {
  title: string;
  date: string;
  start: string;
  end: string;
  description?: string;
  location?: string;
  color?: string;
  status?: ScheduleEventRecord["status"];
};

export type TodoPayload = {
  title: string;
  date: string;
  description?: string;
  priority?: TodoRecord["priority"];
  dueTime?: string;
  status?: TodoRecord["status"];
};

export type GoalPayload = {
  scopeType: ScopeType;
  scopeKey: string;
  title: string;
  description?: string;
  status?: GoalRecord["status"];
};

export type ImportOptions = {
  dryRun?: boolean;
  atomic?: boolean;
  continueOnError?: boolean;
  source?: string;
};

export type SettingsPayload = Partial<
  Pick<
    AppSettingRecord,
    | "timezone"
    | "weekStartsOn"
    | "timeGridStartMinute"
    | "timeGridEndMinute"
    | "timeSlotIntervalMinute"
    | "locale"
    | "allowLanAccess"
  >
>;

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers:
      options.body === undefined
        ? undefined
        : { "Content-Type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const envelope = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !envelope.success || envelope.data === null) {
    throw new Error(envelope.error?.message ?? "Request failed.");
  }

  return envelope.data;
}

export const api = {
  getDayPlan(date: string) {
    return request<DayPlan>(`/api/day/${date}`);
  },
  getScopePlan(scope: "week" | "month" | "year", key: string) {
    return request<ScopePlan>(`/api/${scope}/${key}`);
  },
  createEvent(input: EventPayload) {
    return request<ScheduleEventRecord>("/api/events", {
      method: "POST",
      body: input
    });
  },
  updateEvent(id: string, input: Partial<EventPayload>) {
    return request<ScheduleEventRecord>(`/api/events/${id}`, {
      method: "PATCH",
      body: input
    });
  },
  deleteEvent(id: string) {
    return request<{ id: string; deleted: boolean }>(`/api/events/${id}`, {
      method: "DELETE"
    });
  },
  createTodo(input: TodoPayload) {
    return request<TodoRecord>("/api/todos", { method: "POST", body: input });
  },
  updateTodo(id: string, input: Partial<TodoPayload>) {
    return request<TodoRecord>(`/api/todos/${id}`, {
      method: "PATCH",
      body: input
    });
  },
  deleteTodo(id: string) {
    return request<{ id: string; deleted: boolean }>(`/api/todos/${id}`, {
      method: "DELETE"
    });
  },
  createGoal(input: GoalPayload) {
    return request<GoalRecord>("/api/goals", { method: "POST", body: input });
  },
  updateGoal(id: string, input: Partial<GoalPayload>) {
    return request<GoalRecord>(`/api/goals/${id}`, {
      method: "PATCH",
      body: input
    });
  },
  deleteGoal(id: string) {
    return request<{ id: string; deleted: boolean }>(`/api/goals/${id}`, {
      method: "DELETE"
    });
  },
  setReflection(scopeType: ScopeType, scopeKey: string, content: string) {
    return request<ReflectionRecord>(
      `/api/reflections/${scopeType}/${scopeKey}`,
      {
        method: "PUT",
        body: { content }
      }
    );
  },
  exportData() {
    return request<ExportData>("/api/export");
  },
  importData(input: ExportData, options: ImportOptions = {}) {
    const params = new URLSearchParams();
    if (options.dryRun !== undefined) {
      params.set("dryRun", String(options.dryRun));
    }
    if (options.atomic !== undefined) {
      params.set("atomic", String(options.atomic));
    }
    if (options.continueOnError !== undefined) {
      params.set("continueOnError", String(options.continueOnError));
    }
    if (options.source) {
      params.set("source", options.source);
    }
    const query = params.toString();
    return request<ImportResult>(`/api/import${query ? `?${query}` : ""}`, {
      method: "POST",
      body: input
    });
  },
  getSettings() {
    return request<AppSettingRecord>("/api/settings");
  },
  updateSettings(input: SettingsPayload) {
    return request<AppSettingRecord>("/api/settings", {
      method: "PATCH",
      body: input
    });
  },
  backupData(outputDir?: string) {
    return request<{ path: string }>("/api/backup", {
      method: "POST",
      body: outputDir ? { outputDir } : {}
    });
  },
  checkForUpdates() {
    return request<UpdateCheckResult>("/api/updates/check");
  },
  getUpdateStatus() {
    return request<UpdateState>("/api/updates/status");
  },
  applyUpdate() {
    return request<UpdateState>("/api/updates/apply", { method: "POST" });
  }
};
