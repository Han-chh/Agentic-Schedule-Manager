import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  CheckCircle2,
  Circle,
  CircleCheck,
  Clock,
  ListChecks,
  NotebookText,
  Plus,
  Target
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatMinutesToTime } from "@schedule/shared/date/time";
import type { ScheduleEventRecord } from "@schedule/shared/types";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Textarea,
  useToast
} from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";

export function DayPage() {
  const { date = format(new Date(), "yyyy-MM-dd") } = useParams();
  const [reflection, setReflection] = useState("");
  const [reflectionLoaded, setReflectionLoaded] = useState(false);
  const [todoTitle, setTodoTitle] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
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
      void invalidateDay();
    }
  });

  const updateTodo = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "OPEN" | "DONE" }) =>
      api.updateTodo(id, { status }),
    onSuccess: () => void invalidateDay()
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

  const createGoal = useMutation({
    mutationFn: api.createGoal,
    onSuccess: () => {
      setGoalTitle("");
      void invalidateDay();
    }
  });

  const updateGoal = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "OPEN" | "DONE" }) =>
      api.updateGoal(id, { status }),
    onSuccess: () => void invalidateDay()
  });

  const completion = useMemo(() => {
    const stats = dayQuery.data?.stats;
    if (!stats || stats.todoCount === 0) {
      return "0%";
    }
    return `${Math.round((stats.completedTodoCount / stats.todoCount) * 100)}%`;
  }, [dayQuery.data?.stats]);

  const handleTodoSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = todoTitle.trim();
    if (title) {
      createTodo.mutate({ title, date, priority: "MEDIUM" });
    }
  };

  const handleGoalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = goalTitle.trim();
    if (title) {
      createGoal.mutate({ title, scopeType: "DAILY", scopeKey: date });
    }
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
            </div>
            <div className="two-column-grid">
              <Card
                title={t("day.events")}
                description={t("day.eventsDescription")}
              >
                {dayQuery.data.events.length > 0 ? (
                  <ul className="status-list">
                    {dayQuery.data.events.map((event) => (
                      <li className="status-row" key={event.id}>
                        <button
                          className="status-dot"
                          aria-label={t("week.toggleEvent")}
                          onClick={() =>
                            updateEvent.mutate({
                              id: event.id,
                              status:
                                event.status === "DONE" ? "PLANNED" : "DONE"
                            })
                          }
                        />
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
                          {event.status === "DONE" ? (
                            <CircleCheck size={14} />
                          ) : (
                            <Circle size={14} />
                          )}
                        </span>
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
                <form className="inline-form" onSubmit={handleTodoSubmit}>
                  <Input
                    label={t("week.todoTitle")}
                    value={todoTitle}
                    onChange={(event) => setTodoTitle(event.target.value)}
                  />
                  <Button type="submit" size="sm" icon={<Plus size={14} />}>
                    {t("common.add")}
                  </Button>
                </form>
                <ul className="status-list">
                  {dayQuery.data.todos.map((todo) => (
                    <li className="status-row" key={todo.id}>
                      <button
                        className={
                          todo.status === "DONE"
                            ? "status-dot"
                            : "status-dot status-dot--coral"
                        }
                        aria-label={t("week.toggleTodo")}
                        onClick={() =>
                          updateTodo.mutate({
                            id: todo.id,
                            status: todo.status === "DONE" ? "OPEN" : "DONE"
                          })
                        }
                      />
                      <span
                        className={todo.status === "DONE" ? "is-complete" : ""}
                      >
                        {todo.title}
                      </span>
                      <span className="muted">{todo.priority}</span>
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
            <form className="inline-form" onSubmit={handleGoalSubmit}>
              <Input
                label={t("review.goalTitle")}
                value={goalTitle}
                onChange={(event) => setGoalTitle(event.target.value)}
              />
              <Button type="submit" size="sm" icon={<Plus size={14} />}>
                {t("common.add")}
              </Button>
            </form>
            <ul className="status-list">
              {dayQuery.data.goals.map((goal) => (
                <li className="status-row" key={goal.id}>
                  <button
                    className={
                      goal.status === "DONE"
                        ? "status-dot"
                        : "status-dot status-dot--amber"
                    }
                    aria-label={t("review.toggleGoal")}
                    onClick={() =>
                      updateGoal.mutate({
                        id: goal.id,
                        status: goal.status === "DONE" ? "OPEN" : "DONE"
                      })
                    }
                  />
                  <span className={goal.status === "DONE" ? "is-complete" : ""}>
                    {goal.title}
                  </span>
                  <span className="muted">
                    {goal.status === "DONE"
                      ? t("common.done")
                      : t("common.open")}
                  </span>
                </li>
              ))}
            </ul>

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
    </div>
  );
}
