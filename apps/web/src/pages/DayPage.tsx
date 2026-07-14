import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  CheckCircle2,
  Circle,
  CircleCheck,
  Clock,
  ListChecks,
  NotebookText,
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
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Textarea,
  useToast
} from "../components/ui";
import { useI18n } from "../i18n";
import { api, type GoalPayload, type TodoPayload } from "../lib/api";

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

function priorityClass(priority: TodoRecord["priority"]): string {
  return `priority-badge priority-badge--${priority.toLowerCase()}`;
}

export function DayPage() {
  const { date = format(new Date(), "yyyy-MM-dd") } = useParams();
  const [reflection, setReflection] = useState("");
  const [reflectionLoaded, setReflectionLoaded] = useState(false);
  const [todoTitle, setTodoTitle] = useState("");
  const [todoPriority, setTodoPriority] =
    useState<TodoRecord["priority"]>("MEDIUM");
  const [todoDialogOpen, setTodoDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoRecord | null>(null);
  const [todoForm, setTodoForm] = useState(() => emptyTodoForm(date));
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [goalForm, setGoalForm] = useState<GoalFormState>(emptyGoalForm);
  const queryClient = useQueryClient();
  const { formatDate, t } = useI18n();
  const { showToast } = useToast();

  const dayQuery = useQuery({
    queryKey: ["day-plan", date],
    queryFn: () => api.getDayPlan(date)
  });

  const invalidateDay = () =>
    queryClient.invalidateQueries({ queryKey: ["day-plan", date] });

  useEffect(() => {
    if (dayQuery.data) {
      setReflection(dayQuery.data.reflection?.content ?? "");
      setReflectionLoaded(true);
    }
  }, [dayQuery.data]);

  const saveReflection = useMutation({
    mutationFn: (content: string) => api.setReflection("DAILY", date, content),
    onSuccess: () => {
      void invalidateDay();
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("day.reflectionSaveFailed"),
        message: error.message
      })
  });

  useEffect(() => {
    if (!reflectionLoaded) {
      return;
    }
    const timeout = window.setTimeout(() => {
      if (reflection !== (dayQuery.data?.reflection?.content ?? "")) {
        saveReflection.mutate(reflection);
      }
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [
    dayQuery.data?.reflection?.content,
    reflection,
    reflectionLoaded,
    saveReflection
  ]);

  const createTodo = useMutation({
    mutationFn: api.createTodo,
    onSuccess: () => {
      setTodoTitle("");
      setTodoPriority("MEDIUM");
      void invalidateDay();
    }
  });

  const updateTodo = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TodoPayload> }) =>
      api.updateTodo(id, input),
    onSuccess: () => {
      void invalidateDay();
      setTodoDialogOpen(false);
      setEditingTodo(null);
      showToast({ type: "success", title: t("week.todoSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("week.todoSaveFailed"),
        message: error.message
      })
  });

  const toggleTodo = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "OPEN" | "DONE" }) =>
      api.updateTodo(id, { status }),
    onSuccess: () => void invalidateDay()
  });

  const deleteTodo = useMutation({
    mutationFn: api.deleteTodo,
    onSuccess: () => {
      void invalidateDay();
      setTodoDialogOpen(false);
      setEditingTodo(null);
      showToast({ type: "success", title: t("week.todoDeleted") });
    }
  });

  const updateEvent = useMutation({
    mutationFn: ({
      id,
      status
    }: {
      id: string;
      status: ScheduleEventRecord["status"];
    }) => api.updateEvent(id, { status }),
    onSuccess: () => void invalidateDay(),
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
      void invalidateDay();
      showToast({ type: "success", title: t("week.eventDeleted") });
    }
  });

  const createGoal = useMutation({
    mutationFn: api.createGoal,
    onSuccess: () => {
      setGoalTitle("");
      void invalidateDay();
    }
  });

  const updateGoal = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<GoalPayload> }) =>
      api.updateGoal(id, input),
    onSuccess: () => {
      void invalidateDay();
      setGoalDialogOpen(false);
      setEditingGoal(null);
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
    onSuccess: () => void invalidateDay(),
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
      void invalidateDay();
      setGoalDialogOpen(false);
      setEditingGoal(null);
    }
  });

  const completion = useMemo(() => {
    const stats = dayQuery.data?.stats;
    if (!stats || stats.todoCount === 0) {
      return "0%";
    }
    return `${Math.round((stats.completedTodoCount / stats.todoCount) * 100)}%`;
  }, [dayQuery.data?.stats]);

  const goalCompletion = useMemo(() => {
    const currentGoals = dayQuery.data?.goals ?? [];
    if (currentGoals.length === 0) {
      return "0%";
    }
    const completedGoals = currentGoals.filter(
      (goal) => goal.status === "DONE"
    ).length;
    return `${Math.round((completedGoals / currentGoals.length) * 100)}%`;
  }, [dayQuery.data?.goals]);

  const handleTodoSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = todoTitle.trim();
    if (title) {
      createTodo.mutate({ title, date, priority: todoPriority });
    }
  };

  const openTodoDialog = (todo: TodoRecord) => {
    setEditingTodo(todo);
    setTodoForm(todoToForm(todo));
    setTodoDialogOpen(true);
  };

  const handleTodoEditSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTodo) {
      return;
    }
    updateTodo.mutate({ id: editingTodo.id, input: todoPayload(todoForm) });
  };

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

  const todos = dayQuery.data?.todos ?? [];
  const openTodos = todos.filter((todo) => todo.status !== "DONE");
  const doneTodos = todos.filter((todo) => todo.status === "DONE");
  const goals = dayQuery.data?.goals ?? [];
  const openGoals = goals.filter((goal) => goal.status !== "DONE");
  const doneGoals = goals.filter((goal) => goal.status === "DONE");

  const handleGoalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = goalTitle.trim();
    if (title) {
      createGoal.mutate({ title, scopeType: "DAILY", scopeKey: date });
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

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("day.kicker")}</p>
          <h1 className="page-title">
            {formatDate(parseISO(date), {
              weekday: "long",
              month: "long",
              day: "numeric"
            })}
          </h1>
          <p className="page-description">{t("day.description")}</p>
        </div>
        <Link to="/">
          <Button variant="secondary">{t("common.backToWeek")}</Button>
        </Link>
      </header>

      {dayQuery.isLoading ? <LoadingState title={t("common.loading")} /> : null}
      {dayQuery.isError ? (
        <ErrorState
          title={t("day.loadFailed")}
          description={(dayQuery.error as Error).message}
        />
      ) : null}

      {dayQuery.data ? (
        <div className="workspace-grid">
          <section className="surface-band">
            <div className="section-heading">
              <h2>{t("day.plan")}</h2>
              <ListChecks size={18} />
            </div>
            <div className="metric-grid">
              <Card
                title={String(dayQuery.data.stats.eventCount)}
                description={t("review.events")}
              >
                <Clock size={22} />
              </Card>
              <Card title={completion} description={t("review.todosCompleted")}>
                <CheckCircle2 size={22} />
              </Card>
              <Card
                title={goalCompletion}
                description={t("review.goalsCompleted")}
              >
                <Target size={22} />
              </Card>
            </div>
            <div className="two-column-grid">
              <Card
                title={t("day.events")}
                description={t("day.eventsDescription")}
              >
                {dayQuery.data.events.length > 0 ? (
                  <ul className="status-list">
                    {dayQuery.data.events.map((event) => (
                      <li
                        className="status-row status-row--with-delete"
                        key={event.id}
                      >
                        <button
                          type="button"
                          className="complete-toggle"
                          aria-label={t("week.toggleEvent")}
                          onClick={() =>
                            updateEvent.mutate({
                              id: event.id,
                              status:
                                event.status === "DONE" ? "PLANNED" : "DONE"
                            })
                          }
                        >
                          {event.status === "DONE" ? (
                            <CircleCheck size={18} />
                          ) : (
                            <Circle size={18} />
                          )}
                        </button>
                        <span
                          className={
                            event.status === "DONE" ? "is-complete" : ""
                          }
                        >
                          {event.title}
                        </span>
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
                ) : (
                  <EmptyState
                    title={t("day.noEvents")}
                    description={t("day.noEventsDescription")}
                  />
                )}
              </Card>
              <Card
                title={t("day.todos")}
                description={t("day.todosDescription")}
              >
                <form
                  className="inline-form todo-create-form"
                  autoComplete="off"
                  onSubmit={handleTodoSubmit}
                >
                  <Input
                    label={t("week.todoTitle")}
                    value={todoTitle}
                    onChange={(event) => setTodoTitle(event.target.value)}
                  />
                  <label className="input-field compact-field">
                    <span className="input-label">
                      {t("week.todoPriority")}
                    </span>
                    <select
                      autoComplete="off"
                      className="input-control"
                      value={todoPriority}
                      onChange={(event) =>
                        setTodoPriority(
                          event.target.value as TodoRecord["priority"]
                        )
                      }
                    >
                      <option value="LOW">{t("week.priorityLow")}</option>
                      <option value="MEDIUM">{t("week.priorityMedium")}</option>
                      <option value="HIGH">{t("week.priorityHigh")}</option>
                    </select>
                  </label>
                  <Button type="submit" size="sm" icon={<Plus size={14} />}>
                    {t("common.add")}
                  </Button>
                </form>
                <ul className="status-list todo-list">
                  {openTodos.map((todo) => (
                    <li className="status-row todo-row" key={todo.id}>
                      <button
                        type="button"
                        className="complete-toggle"
                        aria-label={t("week.toggleTodo")}
                        onClick={() =>
                          toggleTodo.mutate({
                            id: todo.id,
                            status: "DONE"
                          })
                        }
                      >
                        <Circle size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openTodoDialog(todo)}
                        className="text-action"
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
                  {doneTodos.length > 0 ? (
                    <li className="todo-completed-divider">
                      <span>{t("common.done")}</span>
                    </li>
                  ) : null}
                  {doneTodos.map((todo) => (
                    <li className="status-row todo-row" key={todo.id}>
                      <button
                        type="button"
                        className="complete-toggle"
                        aria-label={t("week.toggleTodo")}
                        onClick={() =>
                          toggleTodo.mutate({
                            id: todo.id,
                            status: "OPEN"
                          })
                        }
                      >
                        <CircleCheck size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openTodoDialog(todo)}
                        className="text-action is-complete"
                      >
                        {todo.title}
                      </button>
                      <span
                        className={`${priorityClass(todo.priority)} is-complete`}
                      >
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
              </Card>
            </div>
          </section>

          <aside className="surface-band">
            <div className="section-heading">
              <h2>{t("day.goals")}</h2>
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
              <Button type="submit" size="sm" icon={<Plus size={14} />}>
                {t("common.add")}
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

            <div className="section-heading">
              <h2>{t("day.reflection")}</h2>
              <NotebookText size={18} />
            </div>
            <Textarea
              label={t("day.reflectionLabel")}
              placeholder={t("day.reflectionPlaceholder")}
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
            />
            <div className="form-status-row">
              <Button
                onClick={() => saveReflection.mutate(reflection)}
                disabled={saveReflection.isPending}
              >
                {t("day.saveReflection")}
              </Button>
              <span className="muted">
                {saveReflection.isPending
                  ? t("common.saving")
                  : t("day.autosaveReady")}
              </span>
            </div>
          </aside>
        </div>
      ) : null}

      <Dialog
        open={todoDialogOpen}
        title={t("week.editTodoTitle")}
        description={t("week.todoDetailsDescription")}
        closeLabel={t("common.close")}
        onClose={() => setTodoDialogOpen(false)}
        footer={
          <>
            {editingTodo ? (
              <Button
                type="button"
                variant="danger"
                icon={<Trash2 size={16} />}
                onClick={() => deleteTodo.mutate(editingTodo.id)}
              >
                {t("common.delete")}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => setTodoDialogOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              form="day-todo-form"
              icon={<Pencil size={16} />}
            >
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form
          id="day-todo-form"
          className="page-stack"
          autoComplete="off"
          onSubmit={handleTodoEditSubmit}
        >
          <Input
            label={t("common.title")}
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
            <Input
              label={t("common.date")}
              type="date"
              value={todoForm.date}
              required
              onChange={(event) =>
                setTodoForm((current) => ({
                  ...current,
                  date: event.target.value
                }))
              }
            />
            <label className="input-field">
              <span className="input-label">{t("week.todoPriority")}</span>
              <select
                autoComplete="off"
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
                autoComplete="off"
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
        </form>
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
            <Button
              type="submit"
              form="day-goal-form"
              icon={<Pencil size={16} />}
            >
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form
          id="day-goal-form"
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
