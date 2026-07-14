import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import {
  addDays,
  endOfISOWeek,
  endOfMonth,
  format,
  isSameMonth,
  parseISO,
  startOfISOWeek,
  startOfMonth
} from "date-fns";
import {
  BarChart3,
  CalendarDays,
  Circle,
  CircleCheck,
  NotebookPen,
  Pencil,
  Plus,
  Target,
  Trash2
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatMinutesToTime } from "@schedule/shared/date/time";
import type {
  GoalRecord,
  ScheduleEventRecord,
  TodoRecord
} from "@schedule/shared/types";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Textarea,
  useToast
} from "../components/ui";
import { useI18n } from "../i18n";
import {
  api,
  type EventPayload,
  type GoalPayload,
  type ScopePlan,
  type TodoPayload
} from "../lib/api";

type EventFormState = {
  title: string;
  date: string;
  start: string;
  end: string;
  description: string;
  location: string;
};

type TodoFormState = {
  title: string;
  date: string;
  description: string;
  priority: TodoRecord["priority"];
  status: TodoRecord["status"];
};

type GoalFormState = {
  title: string;
  description: string;
  status: GoalRecord["status"];
};

const emptyEventForm = (date: string): EventFormState => ({
  title: "",
  date,
  start: "09:00",
  end: "10:00",
  description: "",
  location: ""
});

const emptyTodoForm = (date: string): TodoFormState => ({
  title: "",
  date,
  description: "",
  priority: "MEDIUM",
  status: "OPEN"
});

const emptyGoalForm: GoalFormState = {
  title: "",
  description: "",
  status: "OPEN"
};

function eventToForm(event: ScheduleEventRecord): EventFormState {
  return {
    title: event.title,
    date: event.date,
    start: formatMinutesToTime(event.startMinute),
    end: formatMinutesToTime(event.endMinute),
    description: event.description ?? "",
    location: event.location ?? ""
  };
}

function eventPayload(form: EventFormState): EventPayload {
  return {
    title: form.title.trim(),
    date: form.date,
    start: form.start,
    end: form.end,
    description: form.description.trim() || undefined,
    location: form.location.trim() || undefined
  };
}

function todoToForm(todo: TodoRecord): TodoFormState {
  return {
    title: todo.title,
    date: todo.date,
    description: todo.description ?? "",
    priority: todo.priority,
    status: todo.status
  };
}

function todoPayload(form: TodoFormState): TodoPayload {
  return {
    title: form.title.trim(),
    date: form.date,
    description: form.description.trim() || undefined,
    priority: form.priority,
    status: form.status
  };
}

function goalToForm(goal: GoalRecord): GoalFormState {
  return {
    title: goal.title,
    description: goal.description ?? "",
    status: goal.status
  };
}

function goalPayload(form: GoalFormState): Partial<GoalPayload> {
  return {
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    status: form.status
  };
}

function completionPercent(completed: number, total: number): string {
  if (total === 0) {
    return "0%";
  }
  return `${Math.round((completed / total) * 100)}%`;
}

function summarizeText(value: string | null | undefined): string {
  const normalized = value?.trim();
  if (!normalized) {
    return "";
  }
  return normalized.length > 90 ? `${normalized.slice(0, 90)}...` : normalized;
}

function getMonthComparisonKeys(monthKey: string): string[] {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) {
    return [];
  }
  const year = monthKey.slice(0, 4);
  return Array.from(
    { length: 12 },
    (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`
  );
}

function priorityClass(priority: TodoRecord["priority"]): string {
  return `priority-badge priority-badge--${priority.toLowerCase()}`;
}

export function MonthPage() {
  const { monthKey = format(new Date(), "yyyy-MM") } = useParams();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<ScheduleEventRecord | null>(
    null
  );
  const [editingTodo, setEditingTodo] = useState<TodoRecord | null>(null);
  const [eventForm, setEventForm] = useState(() =>
    emptyEventForm(format(new Date(), "yyyy-MM-dd"))
  );
  const [todoForm, setTodoForm] = useState(() =>
    emptyTodoForm(format(new Date(), "yyyy-MM-dd"))
  );
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [goalForm, setGoalForm] = useState<GoalFormState>(emptyGoalForm);
  const [reflection, setReflection] = useState("");
  const queryClient = useQueryClient();
  const { formatDate, t } = useI18n();
  const { showToast } = useToast();

  const formatPriority = (priority: TodoRecord["priority"]) => {
    switch (priority) {
      case "LOW":
        return t("week.priorityLow");
      case "HIGH":
        return t("week.priorityHigh");
      case "MEDIUM":
      default:
        return t("week.priorityMedium");
    }
  };

  const monthDate = useMemo(() => parseISO(`${monthKey}-01`), [monthKey]);
  const monthDays = useMemo(() => {
    const start = startOfISOWeek(startOfMonth(monthDate));
    const end = endOfISOWeek(endOfMonth(monthDate));
    const days: Date[] = [];
    for (let day = start; day <= end; day = addDays(day, 1)) {
      days.push(day);
    }
    return days;
  }, [monthDate]);

  const monthQuery = useQuery({
    queryKey: ["month-calendar", monthKey],
    queryFn: () => api.getScopePlan("month", monthKey)
  });

  const comparisonKeys = useMemo(
    () => getMonthComparisonKeys(monthKey),
    [monthKey]
  );

  const comparisonQueries = useQueries({
    queries: comparisonKeys.map((key) => ({
      queryKey: ["scope-plan", "month", key],
      queryFn: () => api.getScopePlan("month", key),
      enabled: comparisonKeys.length > 0
    }))
  });

  const dayQuery = useQuery({
    queryKey: ["day-plan", selectedDate],
    queryFn: () => api.getDayPlan(selectedDate ?? ""),
    enabled: Boolean(selectedDate)
  });

  const invalidateMonth = () =>
    queryClient.invalidateQueries({ queryKey: ["month-calendar", monthKey] });
  const invalidateMonthComparison = () =>
    queryClient.invalidateQueries({ queryKey: ["scope-plan", "month"] });
  const invalidateDay = () =>
    queryClient.invalidateQueries({ queryKey: ["day-plan", selectedDate] });

  useEffect(() => {
    if (monthQuery.data) {
      setReflection(monthQuery.data.reflection?.content ?? "");
    }
  }, [monthQuery.data]);

  const eventsByDate = new Map<string, ScheduleEventRecord[]>();
  for (const event of monthQuery.data?.events ?? []) {
    eventsByDate.set(event.date, [
      ...(eventsByDate.get(event.date) ?? []),
      event
    ]);
  }

  const todosByDate = new Map<string, TodoRecord[]>();
  for (const todo of monthQuery.data?.todos ?? []) {
    todosByDate.set(todo.date, [...(todosByDate.get(todo.date) ?? []), todo]);
  }

  const refreshPlans = () => {
    void invalidateMonth();
    void invalidateMonthComparison();
    void invalidateDay();
  };

  const createEvent = useMutation({
    mutationFn: api.createEvent,
    onSuccess: () => {
      setEditingEvent(null);
      setEventForm(
        emptyEventForm(selectedDate ?? format(new Date(), "yyyy-MM-dd"))
      );
      refreshPlans();
      showToast({ type: "success", title: t("week.eventSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("week.eventSaveFailed"),
        message: error.message
      })
  });

  const updateEvent = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<EventPayload> }) =>
      api.updateEvent(id, input),
    onSuccess: () => {
      setEditingEvent(null);
      refreshPlans();
      showToast({ type: "success", title: t("week.eventSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("week.eventSaveFailed"),
        message: error.message
      })
  });

  const deleteEvent = useMutation({
    mutationFn: api.deleteEvent,
    onSuccess: () => {
      setEditingEvent(null);
      refreshPlans();
      showToast({ type: "success", title: t("week.eventDeleted") });
    }
  });

  const createTodo = useMutation({
    mutationFn: api.createTodo,
    onSuccess: () => {
      setEditingTodo(null);
      setTodoForm(
        emptyTodoForm(selectedDate ?? format(new Date(), "yyyy-MM-dd"))
      );
      refreshPlans();
      showToast({ type: "success", title: t("week.todoSaved") });
    }
  });

  const updateTodo = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TodoPayload> }) =>
      api.updateTodo(id, input),
    onSuccess: () => {
      setEditingTodo(null);
      refreshPlans();
      showToast({ type: "success", title: t("week.todoSaved") });
    }
  });

  const deleteTodo = useMutation({
    mutationFn: api.deleteTodo,
    onSuccess: () => {
      setEditingTodo(null);
      refreshPlans();
      showToast({ type: "success", title: t("week.todoDeleted") });
    }
  });

  const createGoal = useMutation({
    mutationFn: api.createGoal,
    onSuccess: () => {
      setGoalTitle("");
      refreshPlans();
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("review.goalSaveFailed"),
        message: error.message
      })
  });

  const updateGoal = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<GoalPayload> }) =>
      api.updateGoal(id, input),
    onSuccess: () => {
      setGoalDialogOpen(false);
      setEditingGoal(null);
      refreshPlans();
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("review.goalSaveFailed"),
        message: error.message
      })
  });

  const toggleGoal = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "OPEN" | "DONE" }) =>
      api.updateGoal(id, { status }),
    onSuccess: refreshPlans,
    onError: (error) =>
      showToast({
        type: "error",
        title: t("review.goalSaveFailed"),
        message: error.message
      })
  });

  const deleteGoal = useMutation({
    mutationFn: api.deleteGoal,
    onSuccess: () => {
      setGoalDialogOpen(false);
      setEditingGoal(null);
      refreshPlans();
    }
  });

  const saveReflection = useMutation({
    mutationFn: (content: string) =>
      api.setReflection("MONTHLY", monthKey, content),
    onSuccess: () => {
      refreshPlans();
      showToast({ type: "success", title: t("review.reflectionSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("day.reflectionSaveFailed"),
        message: error.message
      })
  });

  const openDay = (date: string) => {
    setSelectedDate(date);
    setEditingEvent(null);
    setEditingTodo(null);
    setEventForm(emptyEventForm(date));
    setTodoForm(emptyTodoForm(date));
  };

  const editEvent = (event: ScheduleEventRecord) => {
    setEditingEvent(event);
    setEventForm(eventToForm(event));
  };

  const editTodo = (todo: TodoRecord) => {
    setEditingTodo(todo);
    setTodoForm(todoToForm(todo));
  };

  const handleEventSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = eventPayload(eventForm);
    if (editingEvent) {
      updateEvent.mutate({ id: editingEvent.id, input: payload });
    } else {
      createEvent.mutate(payload);
    }
  };

  const handleTodoSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = todoPayload(todoForm);
    if (editingTodo) {
      updateTodo.mutate({ id: editingTodo.id, input: payload });
    } else {
      createTodo.mutate(payload);
    }
  };

  const handleGoalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = goalTitle.trim();
    if (title) {
      createGoal.mutate({ title, scopeType: "MONTHLY", scopeKey: monthKey });
    }
  };

  const openGoalDialog = (goal: GoalRecord) => {
    setEditingGoal(goal);
    setGoalForm(goalToForm(goal));
    setGoalDialogOpen(true);
  };

  const handleGoalEditSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingGoal) {
      return;
    }
    updateGoal.mutate({ id: editingGoal.id, input: goalPayload(goalForm) });
  };

  const comparisonPlans = comparisonQueries
    .map((query, index) => ({
      key: comparisonKeys[index],
      plan: query.data as ScopePlan | undefined
    }))
    .filter((item): item is { key: string; plan: ScopePlan } =>
      Boolean(item.key && item.plan)
    );
  const comparisonLoading = comparisonQueries.some((query) => query.isLoading);
  const goals = monthQuery.data?.goals ?? [];
  const openGoals = goals.filter((goal) => goal.status !== "DONE");
  const doneGoals = goals.filter((goal) => goal.status === "DONE");

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("month.kicker")}</p>
          <h1 className="page-title">
            {formatDate(monthDate, { year: "numeric", month: "long" })}
          </h1>
          <p className="page-description">{t("month.description")}</p>
        </div>
        <CalendarDays size={24} />
      </header>

      {monthQuery.isLoading ? (
        <LoadingState title={t("common.loading")} />
      ) : null}
      {monthQuery.isError ? (
        <ErrorState
          title={t("month.loadFailed")}
          description={(monthQuery.error as Error).message}
        />
      ) : null}

      {monthQuery.data ? (
        <section
          className="month-calendar"
          aria-label={t("month.calendarLabel")}
        >
          {Array.from({ length: 7 }, (_, index) => (
            <div className="month-weekday" key={index}>
              {formatDate(addDays(startOfISOWeek(monthDate), index), {
                weekday: "short"
              })}
            </div>
          ))}
          {monthDays.map((day) => {
            const dateKey = format(day, "yyyy-MM-dd");
            const events = eventsByDate.get(dateKey) ?? [];
            const todos = todosByDate.get(dateKey) ?? [];
            const hiddenItemCount =
              Math.max(0, events.length - 3) + Math.max(0, todos.length - 3);
            return (
              <button
                type="button"
                className={`month-day-cell ${isSameMonth(day, monthDate) ? "" : "month-day-cell--outside"}`}
                key={dateKey}
                onClick={() => openDay(dateKey)}
              >
                <span className="month-day-number">{format(day, "d")}</span>
                <span className="month-day-items">
                  {events.slice(0, 3).map((event) => (
                    <span className="month-event-chip" key={event.id}>
                      {formatMinutesToTime(event.startMinute)} {event.title}
                    </span>
                  ))}
                  {todos.slice(0, 3).map((todo) => (
                    <span
                      className={`month-todo-chip ${todo.status === "DONE" ? "is-complete" : ""}`}
                      key={todo.id}
                    >
                      {todo.title}
                    </span>
                  ))}
                  {hiddenItemCount > 0 ? (
                    <span className="muted">
                      {t("month.moreItems", {
                        count: String(hiddenItemCount)
                      })}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </section>
      ) : null}

      {monthQuery.data ? (
        <>
          <div className="workspace-grid">
            <section className="surface-band">
              <div className="section-heading">
                <h2>{t("review.goals")}</h2>
                <Target size={18} />
              </div>
              <form
                className="inline-form"
                autoComplete="off"
                onSubmit={handleGoalSubmit}
              >
                <Input
                  label={t("review.goalTitle")}
                  value={goalTitle}
                  onChange={(event) => setGoalTitle(event.target.value)}
                />
                <Button
                  type="submit"
                  icon={<Plus size={16} />}
                  disabled={createGoal.isPending}
                >
                  {t("review.addGoal")}
                </Button>
              </form>
              {goals.length > 0 ? (
                <ul className="status-list todo-list">
                  {openGoals.map((goal) => (
                    <li className="status-row todo-row" key={goal.id}>
                      <button
                        type="button"
                        className="complete-toggle"
                        aria-label={t("review.toggleGoal")}
                        onClick={() =>
                          toggleGoal.mutate({ id: goal.id, status: "DONE" })
                        }
                      >
                        <Circle size={18} />
                      </button>
                      <button
                        type="button"
                        className="text-action"
                        onClick={() => openGoalDialog(goal)}
                      >
                        {goal.title}
                      </button>
                      <span className="muted">{t("common.open")}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 size={14} />}
                        aria-label={t("common.delete")}
                        onClick={() => deleteGoal.mutate(goal.id)}
                      />
                    </li>
                  ))}
                  {doneGoals.length > 0 ? (
                    <li className="todo-completed-divider">
                      <span>{t("common.done")}</span>
                    </li>
                  ) : null}
                  {doneGoals.map((goal) => (
                    <li className="status-row todo-row" key={goal.id}>
                      <button
                        type="button"
                        className="complete-toggle"
                        aria-label={t("review.toggleGoal")}
                        onClick={() =>
                          toggleGoal.mutate({ id: goal.id, status: "OPEN" })
                        }
                      >
                        <CircleCheck size={18} />
                      </button>
                      <button
                        type="button"
                        className="text-action is-complete"
                        onClick={() => openGoalDialog(goal)}
                      >
                        {goal.title}
                      </button>
                      <span className="muted is-complete">
                        {t("common.done")}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 size={14} />}
                        aria-label={t("common.delete")}
                        onClick={() => deleteGoal.mutate(goal.id)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={t("review.noGoals")}
                  description={t("review.noGoalsDescription")}
                />
              )}
            </section>

            <aside className="surface-band">
              <div className="section-heading">
                <h2>{t("review.reflection")}</h2>
                <NotebookPen size={18} />
              </div>
              <Textarea
                label={t("review.reflectionLabel", { scope: t("scope.month") })}
                placeholder={t("review.reflectionPlaceholder")}
                value={reflection}
                onChange={(event) => setReflection(event.target.value)}
              />
              <Button
                icon={<NotebookPen size={16} />}
                onClick={() => saveReflection.mutate(reflection)}
                disabled={saveReflection.isPending}
              >
                {t("common.save")}
              </Button>
            </aside>
          </div>

          <section className="surface-band">
            <div className="section-heading comparison-heading">
              <div>
                <h2>{t("review.monthComparison")}</h2>
                <p className="muted">
                  {t("review.monthComparisonDescription")}
                </p>
              </div>
              <BarChart3 size={18} />
            </div>
            {comparisonLoading && comparisonPlans.length === 0 ? (
              <LoadingState title={t("common.loading")} />
            ) : null}
            {comparisonPlans.length > 0 ? (
              <div
                className="comparison-table"
                role="table"
                aria-label={t("review.comparisonLabel")}
              >
                <div className="comparison-row comparison-row--head" role="row">
                  <span role="columnheader">{t("review.period")}</span>
                  <span role="columnheader">{t("review.arrangements")}</span>
                  <span role="columnheader">{t("review.goals")}</span>
                  <span role="columnheader">{t("review.reflection")}</span>
                </div>
                {comparisonPlans.map(({ key, plan }) => {
                  const completedGoals = plan.goals.filter(
                    (goal) => goal.status === "DONE"
                  ).length;
                  const reflectionSummary = summarizeText(
                    plan.reflection?.content
                  );
                  const eventTitles = plan.events
                    .slice(0, 2)
                    .map((event) => event.title);
                  return (
                    <Link
                      className={`comparison-row ${key === monthKey ? "comparison-row--active" : ""}`}
                      role="row"
                      to={`/month/${key}`}
                      key={key}
                    >
                      <strong role="cell">{key}</strong>
                      <span role="cell">
                        {plan.stats.eventCount} {t("review.events")} /{" "}
                        {completionPercent(
                          plan.stats.completedEventCount,
                          plan.stats.eventCount
                        )}
                        {eventTitles.length > 0 ? (
                          <small>{eventTitles.join(" · ")}</small>
                        ) : (
                          <small>{t("review.noArrangements")}</small>
                        )}
                      </span>
                      <span role="cell">
                        {completedGoals}/{plan.goals.length} {t("common.done")}
                        {plan.goals.length > 0 ? (
                          <small>
                            {plan.goals
                              .slice(0, 2)
                              .map((goal) => goal.title)
                              .join(" · ")}
                          </small>
                        ) : (
                          <small>{t("review.noGoals")}</small>
                        )}
                      </span>
                      <span role="cell">
                        {reflectionSummary ? (
                          reflectionSummary
                        ) : (
                          <small>{t("review.noReflection")}</small>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      <Dialog
        open={Boolean(selectedDate)}
        title={
          selectedDate
            ? formatDate(parseISO(selectedDate), {
                month: "long",
                day: "numeric",
                weekday: "long"
              })
            : ""
        }
        description={t("month.dayDialogDescription")}
        closeLabel={t("common.close")}
        onClose={() => setSelectedDate(null)}
      >
        {dayQuery.isLoading ? (
          <LoadingState title={t("common.loading")} />
        ) : null}
        {dayQuery.data ? (
          <div className="month-day-dialog">
            <section className="month-dialog-section">
              <div className="section-heading">
                <h3>{t("day.events")}</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => {
                    setEditingEvent(null);
                    setEventForm(
                      emptyEventForm(
                        selectedDate ?? format(new Date(), "yyyy-MM-dd")
                      )
                    );
                  }}
                >
                  {t("common.add")}
                </Button>
              </div>
              <ul className="status-list">
                {dayQuery.data.events.map((event) => (
                  <li className="status-row month-dialog-row" key={event.id}>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => editEvent(event)}
                    >
                      {event.title}
                    </button>
                    <span className="muted">
                      {formatMinutesToTime(event.startMinute)}-
                      {formatMinutesToTime(event.endMinute)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 size={14} />}
                      aria-label={t("common.delete")}
                      onClick={() => deleteEvent.mutate(event.id)}
                    />
                  </li>
                ))}
              </ul>
              <form
                className="page-stack"
                autoComplete="off"
                onSubmit={handleEventSubmit}
              >
                <Input
                  label={t("common.title")}
                  value={eventForm.title}
                  required
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      title: event.target.value
                    }))
                  }
                />
                <div className="two-column-grid">
                  <Input
                    label={t("common.start")}
                    type="time"
                    value={eventForm.start}
                    required
                    onChange={(event) =>
                      setEventForm((current) => ({
                        ...current,
                        start: event.target.value
                      }))
                    }
                  />
                  <Input
                    label={t("common.end")}
                    type="time"
                    value={eventForm.end}
                    required
                    onChange={(event) =>
                      setEventForm((current) => ({
                        ...current,
                        end: event.target.value
                      }))
                    }
                  />
                </div>
                <Input
                  label={t("week.location")}
                  value={eventForm.location}
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      location: event.target.value
                    }))
                  }
                />
                <Textarea
                  label={t("week.notes")}
                  value={eventForm.description}
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      description: event.target.value
                    }))
                  }
                />
                <div className="form-status-row">
                  <Button
                    type="submit"
                    icon={
                      editingEvent ? <Pencil size={16} /> : <Plus size={16} />
                    }
                  >
                    {editingEvent ? t("common.save") : t("common.add")}
                  </Button>
                  {editingEvent ? (
                    <Button
                      variant="secondary"
                      onClick={() => setEditingEvent(null)}
                    >
                      {t("common.cancel")}
                    </Button>
                  ) : null}
                </div>
              </form>
            </section>

            <section className="month-dialog-section">
              <div className="section-heading">
                <h3>{t("day.todos")}</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => {
                    setEditingTodo(null);
                    setTodoForm(
                      emptyTodoForm(
                        selectedDate ?? format(new Date(), "yyyy-MM-dd")
                      )
                    );
                  }}
                >
                  {t("common.add")}
                </Button>
              </div>
              <ul className="status-list">
                {dayQuery.data.todos.map((todo) => (
                  <li className="status-row month-dialog-row" key={todo.id}>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => editTodo(todo)}
                    >
                      {todo.title}
                    </button>
                    <span className={priorityClass(todo.priority)}>
                      {formatPriority(todo.priority)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 size={14} />}
                      aria-label={t("common.delete")}
                      onClick={() => deleteTodo.mutate(todo.id)}
                    />
                  </li>
                ))}
              </ul>
              <form
                className="page-stack"
                autoComplete="off"
                onSubmit={handleTodoSubmit}
              >
                <Input
                  label={t("week.todoTitle")}
                  value={todoForm.title}
                  required
                  onChange={(event) =>
                    setTodoForm((current) => ({
                      ...current,
                      title: event.target.value
                    }))
                  }
                />
                <div className="two-column-grid">
                  <label className="input-field">
                    <span className="input-label">
                      {t("week.todoPriority")}
                    </span>
                    <select
                      className="input-control"
                      value={todoForm.priority}
                      onChange={(event) =>
                        setTodoForm((current) => ({
                          ...current,
                          priority: event.target.value as TodoRecord["priority"]
                        }))
                      }
                    >
                      <option value="LOW">{t("week.priorityLow")}</option>
                      <option value="MEDIUM">{t("week.priorityMedium")}</option>
                      <option value="HIGH">{t("week.priorityHigh")}</option>
                    </select>
                  </label>
                  <label className="input-field">
                    <span className="input-label">{t("week.todoStatus")}</span>
                    <select
                      className="input-control"
                      value={todoForm.status}
                      onChange={(event) =>
                        setTodoForm((current) => ({
                          ...current,
                          status: event.target.value as TodoRecord["status"]
                        }))
                      }
                    >
                      <option value="OPEN">{t("common.open")}</option>
                      <option value="DONE">{t("common.done")}</option>
                    </select>
                  </label>
                </div>
                <Textarea
                  label={t("week.todoDescription")}
                  value={todoForm.description}
                  onChange={(event) =>
                    setTodoForm((current) => ({
                      ...current,
                      description: event.target.value
                    }))
                  }
                />
                <div className="form-status-row">
                  <Button
                    type="submit"
                    icon={
                      editingTodo ? <Pencil size={16} /> : <Plus size={16} />
                    }
                  >
                    {editingTodo ? t("common.save") : t("common.add")}
                  </Button>
                  {editingTodo ? (
                    <Button
                      variant="secondary"
                      onClick={() => setEditingTodo(null)}
                    >
                      {t("common.cancel")}
                    </Button>
                  ) : null}
                </div>
              </form>
            </section>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={goalDialogOpen}
        title={t("review.editGoalTitle")}
        description={t("review.goalDetailsDescription")}
        closeLabel={t("common.close")}
        onClose={() => setGoalDialogOpen(false)}
        footer={
          <>
            {editingGoal ? (
              <Button
                type="button"
                variant="danger"
                icon={<Trash2 size={16} />}
                onClick={() => deleteGoal.mutate(editingGoal.id)}
              >
                {t("common.delete")}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => setGoalDialogOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="goal-form" icon={<Pencil size={16} />}>
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form
          id="goal-form"
          className="page-stack"
          autoComplete="off"
          onSubmit={handleGoalEditSubmit}
        >
          <Input
            label={t("review.goalTitle")}
            value={goalForm.title}
            required
            onChange={(event) =>
              setGoalForm((current) => ({
                ...current,
                title: event.target.value
              }))
            }
          />
          <label className="input-field">
            <span className="input-label">{t("review.goalStatus")}</span>
            <select
              autoComplete="off"
              className="input-control"
              value={goalForm.status}
              onChange={(event) =>
                setGoalForm((current) => ({
                  ...current,
                  status: event.target.value as GoalRecord["status"]
                }))
              }
            >
              <option value="OPEN">{t("common.open")}</option>
              <option value="DONE">{t("common.done")}</option>
            </select>
          </label>
          <Textarea
            label={t("review.goalDescription")}
            value={goalForm.description}
            onChange={(event) =>
              setGoalForm((current) => ({
                ...current,
                description: event.target.value
              }))
            }
          />
        </form>
      </Dialog>
    </div>
  );
}
