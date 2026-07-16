import type { ScopeType } from "./date/scope";

export type EventStatus = "PLANNED" | "DONE" | "CANCELLED";
export type TodoPriority = "LOW" | "MEDIUM" | "HIGH";
export type TodoStatus = "OPEN" | "DONE";
export type GoalStatus = "OPEN" | "DONE";

export type ScheduleEventRecord = {
  id: string;
  title: string;
  date: string;
  startMinute: number;
  endMinute: number;
  description: string | null;
  categoryId: string | null;
  location: string | null;
  color: string | null;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
};

export type TodoRecord = {
  id: string;
  title: string;
  date: string;
  description: string | null;
  priority: TodoPriority;
  dueMinute: number | null;
  status: TodoStatus;
  sortOrder: number;
  categoryId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GoalRecord = {
  id: string;
  scopeType: ScopeType;
  scopeKey: string;
  title: string;
  description: string | null;
  status: GoalStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type ReflectionRecord = {
  id: string;
  scopeType: ScopeType;
  scopeKey: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type CategoryRecord = {
  id: string;
  name: string;
  color: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TagRecord = {
  id: string;
  name: string;
  color: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AppSettingRecord = {
  id: string;
  timezone: string;
  weekStartsOn: number;
  timeGridStartMinute: number;
  timeGridEndMinute: number;
  timeSlotIntervalMinute: number;
  locale: string;
  allowLanAccess: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ExportData = {
  version: "1.0";
  exportedAt: string;
  events: ScheduleEventRecord[];
  todos: TodoRecord[];
  goals: GoalRecord[];
  reflections: ReflectionRecord[];
  categories: CategoryRecord[];
  tags: TagRecord[];
  settings: AppSettingRecord;
};

export type ImportBatchRecord = {
  id: string;
  source: string;
  externalBatchId: string | null;
  mode: "DRY_RUN" | "ATOMIC" | "CONTINUE_ON_ERROR";
  status: "PENDING" | "SUCCEEDED" | "PARTIAL" | "FAILED";
  summaryJson: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type UpdateCommit = {
  sha: string;
  shortSha: string;
  message: string;
  authoredAt: string;
  url: string;
};

export type UpdateCheckResult = {
  repository: "Han-chh/Agentic-Schedule-Manager";
  branch: "main";
  currentBranch: string;
  currentVersion: string;
  latestVersion: string;
  currentCommit: string;
  latestCommit: string;
  updateAvailable: boolean;
  canUpdate: boolean;
  aheadCount: number;
  behindCount: number;
  blockers: string[];
  commits: UpdateCommit[];
  checkedAt: string;
};

export type UpdateStep =
  | "IDLE"
  | "CHECKING"
  | "BACKING_UP"
  | "PULLING"
  | "INSTALLING"
  | "BUILDING"
  | "MIGRATING"
  | "COMPLETED"
  | "FAILED";

export type UpdateState = {
  status: "IDLE" | "CHECKING" | "UPDATING" | "SUCCEEDED" | "FAILED";
  step: UpdateStep;
  progress: number;
  check: UpdateCheckResult | null;
  backupPath: string | null;
  exportPath: string | null;
  startedAt: string | null;
  completedAt: string | null;
  restartRequired: boolean;
  error: string | null;
};

export type ImportRecordRecord = {
  id: string;
  batchId: string;
  entityType: "event" | "todo" | "goal" | "reflection";
  externalId: string;
  entityId: string | null;
  status: "SUCCEEDED" | "FAILED" | "SKIPPED";
  errorCode: string | null;
  errorMessage: string | null;
};

export type ImportFailure = {
  entityType: ImportRecordRecord["entityType"];
  index: number;
  externalId: string | null;
  code: string;
  message: string;
  details?: Record<string, unknown>;
};

export type ImportResult = {
  dryRun: boolean;
  atomic: boolean;
  continueOnError: boolean;
  batchId: string | null;
  summary: {
    created: number;
    skipped: number;
    failed: number;
  };
  failures: ImportFailure[];
};
