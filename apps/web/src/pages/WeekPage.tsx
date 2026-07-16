import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import {
  addDays,
  format,
  getISOWeek,
  getISOWeekYear,
  startOfISOWeek
} from "date-fns";
import {
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  Clock,
  Goal as GoalIcon,
  NotebookText,
  Pencil,
  Plus,
  Target,
  Trash2
} from "lucide-react";
import {
  type CSSProperties,
  type FormEvent,
  useEffect,
  useMemo,
  useState
} from "react";
import { Link } from "react-router-dom";
import {
  formatMinutesToTime,
  parseTimeToMinutes
} from "@schedule/shared/date/time";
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
  type DayPlan,
  type EventPayload,
  type GoalPayload,
  type TodoPayload
} from "../lib/api";

const defaultGridStartMinute = 6 * 60;
const defaultGridEndMinute = 22 * 60;
const hourSlotHeight = 70;
const minuteHeight = hourSlotHeight / 60;

function buildHourSlots(startMinute: number, endMinute: number): string[] {
  return Array.from(
    { length: Math.ceil((endMinute - startMinute) / 60) },
    (_, index) => formatMinutesToTime(startMinute + index * 60)
  );
}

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

const emptyForm = (date: string): EventFormState => ({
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

function getWeekKey(date: Date): string {
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, "0")}`;
}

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

function completionRatio(completed: number, total: number): string {
  if (total === 0) {
    return "0/0";
  }
  return `${completed}/${total}`;
}

function priorityClass(priority: TodoRecord["priority"]): string {
  return `priority-badge priority-badge--${priority.toLowerCase()}`;
}

export function WeekPage() {
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduleEventRecord | null>(
    null
  );
  const [todoDialogOpen, setTodoDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoRecord | null>(null);
  const [form, setForm] = useState(() =>
    emptyForm(format(new Date(), "yyyy-MM-dd"))
  );
  const [todoForm, setTodoForm] = useState(() =>
    emptyTodoForm(format(new Date(), "yyyy-MM-dd"))
  );
  const [todoTitle, setTodoTitle] = useState("");
  const [todoPriority, setTodoPriority] =
    useState<TodoRecord["priority"]>("MEDIUM");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [goalForm, setGoalForm] = useState<GoalFormState>(emptyGoalForm);
  const [reflection, setReflection] = useState("");
  const [timeRangeForm, setTimeRangeForm] = useState({
    start: formatMinutesToTime(defaultGridStartMinute),
    end: formatMinutesToTime(defaultGridEndMinute)
  });
  const [timeRangeError, setTimeRangeError] = useState("");
  const todayKey = format(new Date(), "yyyy-MM-dd");
  const queryClient = useQueryClient();
  const { formatDate, t } = useI18n();
  const { showToast } = useToast();

  const weekStart = useMemo(() => startOfISOWeek(anchorDate), [anchorDate]);
  const weekKey = useMemo(() => getWeekKey(weekStart), [weekStart]);
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(weekStart, index);
        return {
          key: format(date, "yyyy-MM-dd"),
          name: formatDate(date, { weekday: "short" }),
          date: formatDate(date, { month: "short", day: "numeric" }),
          isToday:
            format(date, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd"),
          isWeekend: index >= 5
        };
      }),
    [formatDate, weekStart]
  );
  const weekRange = `${formatDate(weekStart, { month: "short", day: "numeric", year: "numeric" })} - ${formatDate(
    addDays(weekStart, 6),
    { month: "short", day: "numeric", year: "numeric" }
  )}`;

  const weekQuery = useQuery({
    queryKey: ["week-plan", weekKey],
    queryFn: () => api.getScopePlan("week", weekKey)
  });

  const todayQuery = useQuery({
    queryKey: ["day-plan", todayKey],
    queryFn: () => api.getDayPlan(todayKey)
  });

  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings
  });

  const dayQueries = useQueries({
    queries: days.map((day) => ({
      queryKey: ["day-plan", day.key],
      queryFn: () => api.getDayPlan(day.key)
    }))
  });

  const invalidateWeek = () =>
    queryClient.invalidateQueries({ queryKey: ["week-plan", weekKey] });
  const invalidateToday = () =>
    queryClient.invalidateQueries({ queryKey: ["day-plan", todayKey] });

  useEffect(() => {
    if (weekQuery.data) {
      setReflection(weekQuery.data.reflection?.content ?? "");
    }
  }, [weekQuery.data]);

  useEffect(() => {
    if (!settingsQuery.data) {
      return;
    }

    setTimeRangeForm({
      start: formatMinutesToTime(settingsQuery.data.timeGridStartMinute),
      end: formatMinutesToTime(settingsQuery.data.timeGridEndMinute)
    });
    setTimeRangeError("");
  }, [settingsQuery.data]);

  const gridStartMinute =
    settingsQuery.data?.timeGridStartMinute ?? defaultGridStartMinute;
  const gridEndMinute =
    settingsQuery.data?.timeGridEndMinute ?? defaultGridEndMinute;
  const hourSlots = useMemo(
    () => buildHourSlots(gridStartMinute, gridEndMinute),
    [gridEndMinute, gridStartMinute]
  );

  const createEvent = useMutation({
    mutationFn: api.createEvent,
    onSuccess: () => {
      void invalidateWeek();
      setDialogOpen(false);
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
      void invalidateWeek();
      setDialogOpen(false);
      setEditingEvent(null);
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
      void invalidateWeek();
      setDialogOpen(false);
      setEditingEvent(null);
      showToast({ type: "success", title: t("week.eventDeleted") });
    }
  });

  const toggleEventStatus = useMutation({
    mutationFn: ({
      id,
      status
    }: {
      id: string;
      status: ScheduleEventRecord["status"];
    }) => api.updateEvent(id, { status }),
    onSuccess: () => void invalidateWeek(),
    onError: (error) =>
      showToast({
        type: "error",
        title: t("week.eventSaveFailed"),
        message: error.message
      })
  });

  const updateSettings = useMutation({
    mutationFn: api.updateSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
      showToast({ type: "success", title: t("week.timeRangeSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("week.timeRangeSaveFailed"),
        message: error.message
      })
  });

  const createTodo = useMutation({
    mutationFn: api.createTodo,
    onSuccess: () => {
      setTodoTitle("");
      setTodoPriority("MEDIUM");
      void invalidateWeek();
      void invalidateToday();
    }
  });

  const updateTodo = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TodoPayload> }) =>
      api.updateTodo(id, input),
    onSuccess: () => {
      void invalidateWeek();
      void invalidateToday();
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
    onSuccess: () => {
      void invalidateWeek();
      void invalidateToday();
    }
  });

  const deleteTodo = useMutation({
    mutationFn: api.deleteTodo,
    onSuccess: () => {
      void invalidateWeek();
      void invalidateToday();
      setTodoDialogOpen(false);
      setEditingTodo(null);
      showToast({ type: "success", title: t("week.todoDeleted") });
    }
  });

  const createGoal = useMutation({
    mutationFn: api.createGoal,
    onSuccess: () => {
      setGoalTitle("");
      void invalidateWeek();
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
      void invalidateWeek();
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
    onSuccess: () => void invalidateWeek(),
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
      void invalidateWeek();
      setGoalDialogOpen(false);
      setEditingGoal(null);
    }
  });

  const saveReflection = useMutation({
    mutationFn: (content: string) =>
      api.setReflection("WEEKLY", weekKey, content),
    onSuccess: () => {
      void invalidateWeek();
      showToast({ type: "success", title: t("review.reflectionSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("day.reflectionSaveFailed"),
        message: error.message
      })
  });

  const openCreateDialog = (date = format(weekStart, "yyyy-MM-dd")) => {
    setEditingEvent(null);
    setForm(emptyForm(date));
    setDialogOpen(true);
  };

  const openEditDialog = (event: ScheduleEventRecord) => {
    setEditingEvent(event);
    setForm(eventToForm(event));
    setDialogOpen(true);
  };

  const openTodoDialog = (todo: TodoRecord) => {
    setEditingTodo(todo);
    setTodoForm(todoToForm(todo));
    setTodoDialogOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = eventPayload(form);
    if (editingEvent) {
      updateEvent.mutate({ id: editingEvent.id, input: payload });
    } else {
      createEvent.mutate(payload);
    }
  };

  const handleTodoSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = todoTitle.trim();
    if (!title) {
      return;
    }
    createTodo.mutate({ title, date: todayKey, priority: todoPriority });
  };

  const handleTodoEditSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTodo) {
      return;
    }
    updateTodo.mutate({ id: editingTodo.id, input: todoPayload(todoForm) });
  };

  const handleGoalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = goalTitle.trim();
    if (title) {
      createGoal.mutate({ title, scopeType: "WEEKLY", scopeKey: weekKey });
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

  const eventsByDate = new Map<string, ScheduleEventRecord[]>();
  for (const event of weekQuery.data?.events ?? []) {
    eventsByDate.set(event.date, [
      ...(eventsByDate.get(event.date) ?? []),
      event
    ]);
  }

  const todosByDate = new Map<string, TodoRecord[]>();
  for (const todo of weekQuery.data?.todos ?? []) {
    todosByDate.set(todo.date, [...(todosByDate.get(todo.date) ?? []), todo]);
  }

  const dayPlansByDate = new Map<string, DayPlan>();
  dayQueries.forEach((query, index) => {
    const day = days[index];
    if (day && query.data) {
      dayPlansByDate.set(day.key, query.data as DayPlan);
    }
  });

  const toggleEvent = (event: ScheduleEventRecord) => {
    toggleEventStatus.mutate({
      id: event.id,
      status: event.status === "DONE" ? "PLANNED" : "DONE"
    });
  };

  const handleTimeRangeSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const startMinute = parseTimeToMinutes(timeRangeForm.start);
      const endMinute = parseTimeToMinutes(timeRangeForm.end);
      if (startMinute >= endMinute) {
        setTimeRangeError(t("week.timeRangeInvalid"));
        return;
      }

      setTimeRangeError("");
      updateSettings.mutate({
        timeGridStartMinute: startMinute,
        timeGridEndMinute: endMinute
      });
    } catch {
      setTimeRangeError(t("week.timeRangeInvalid"));
    }
  };

  const todayTodos = todayQuery.data?.todos ?? [];
  const openTodos = todayTodos.filter((todo) => todo.status !== "DONE");
  const doneTodos = todayTodos.filter((todo) => todo.status === "DONE");
  const weekGoals = weekQuery.data?.goals ?? [];
  const openGoals = weekGoals.filter((goal) => goal.status !== "DONE");
  const doneGoals = weekGoals.filter((goal) => goal.status === "DONE");

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("week.kicker")}</p>
          <h1 className="page-title">{weekRange}</h1>
          <p className="page-description">{t("week.description")}</p>
        </div>
        <div className="topbar-actions">
          <Button
            variant="secondary"
            icon={<ChevronLeft size={16} />}
            aria-label={t("week.previous")}
            onClick={() => setAnchorDate(addDays(anchorDate, -7))}
          />
          <Button
            variant="secondary"
            icon={<CalendarPlus size={16} />}
            onClick={() => setAnchorDate(new Date())}
          >
            {t("common.today")}
          </Button>
          <Button
            variant="secondary"
            icon={<ChevronRight size={16} />}
            aria-label={t("week.next")}
            onClick={() => setAnchorDate(addDays(anchorDate, 7))}
          />
          <Button icon={<Plus size={16} />} onClick={() => openCreateDialog()}>
            {t("common.add")}
          </Button>
        </div>
      </header>

      <form className="calendar-range-form" onSubmit={handleTimeRangeSubmit}>
        <Clock size={18} />
        <Input
          label={t("week.displayStart")}
          type="time"
          value={timeRangeForm.start}
          error={timeRangeError}
          onChange={(event) =>
            setTimeRangeForm((current) => ({
              ...current,
              start: event.target.value
            }))
          }
        />
        <Input
          label={t("week.displayEnd")}
          type="time"
          value={timeRangeForm.end}
          onChange={(event) =>
            setTimeRangeForm((current) => ({
              ...current,
              end: event.target.value
            }))
          }
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={updateSettings.isPending || settingsQuery.isLoading}
        >
          {updateSettings.isPending ? t("common.saving") : t("common.save")}
        </Button>
      </form>

      {weekQuery.isLoading ? (
        <LoadingState title={t("common.loading")} />
      ) : null}
      {weekQuery.isError ? (
        <ErrorState
          title={t("week.loadFailed")}
          description={(weekQuery.error as Error).message}
        />
      ) : null}

      {weekQuery.data ? (
        <div className="workspace-grid">
          <section
            className="calendar-scroll"
            aria-label={t("week.calendarLabel")}
          >
            <div className="calendar-board">
              <div className="calendar-head">
                <div className="calendar-time">{t("week.time")}</div>
                {days.map((day) => (
                  <div
                    key={day.key}
                    className={`calendar-cell calendar-day-header ${day.isToday ? "day-today" : ""} ${
                      day.isWeekend ? "day-weekend" : ""
                    }`}
                  >
                    <Link to={`/day/${day.key}`} className="day-head">
                      <span className="day-name">{day.name}</span>
                      <span className="day-date">{day.date}</span>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Plus size={14} />}
                      onClick={() => openCreateDialog(day.key)}
                    >
                      {t("week.addHere")}
                    </Button>
                  </div>
                ))}
              </div>
              <div
                className="calendar-grid"
                style={
                  {
                    "--calendar-body-height": `${(gridEndMinute - gridStartMinute) * minuteHeight}px`
                  } as CSSProperties
                }
              >
                <div className="calendar-time-column">
                  {hourSlots.map((time) => (
                    <div className="calendar-time time-slot" key={time}>
                      {time}
                    </div>
                  ))}
                  <div className="calendar-time calendar-time-end">
                    {formatMinutesToTime(gridEndMinute)}
                  </div>
                </div>
                {days.map((day) => (
                  <div
                    key={day.key}
                    className="calendar-cell calendar-day-column time-slot"
                  >
                    {(eventsByDate.get(day.key) ?? []).map((event) => {
                      if (
                        event.endMinute <= gridStartMinute ||
                        event.startMinute >= gridEndMinute
                      ) {
                        return null;
                      }
                      const visibleStartMinute = Math.max(
                        gridStartMinute,
                        event.startMinute
                      );
                      const visibleEndMinute = Math.min(
                        gridEndMinute,
                        event.endMinute
                      );
                      const top =
                        (visibleStartMinute - gridStartMinute) * minuteHeight;
                      const height = Math.max(
                        66,
                        (visibleEndMinute - visibleStartMinute) * minuteHeight
                      );
                      return (
                        <div
                          key={event.id}
                          role="button"
                          tabIndex={0}
                          className={`timeline-card timeline-card--${event.status.toLowerCase()}`}
                          style={{
                            top: `${top}px`,
                            height: `${height}px`
                          }}
                          onClick={() => openEditDialog(event)}
                          onKeyDown={(keyEvent) => {
                            if (
                              keyEvent.key === "Enter" ||
                              keyEvent.key === " "
                            ) {
                              keyEvent.preventDefault();
                              openEditDialog(event);
                            }
                          }}
                        >
                          <span className="timeline-card__main">
                            <strong
                              className={
                                event.status === "DONE" ? "is-complete" : ""
                              }
                            >
                              {event.title}
                            </strong>
                            <span className="timeline-card__time">
                              {formatMinutesToTime(event.startMinute)}-
                              {formatMinutesToTime(event.endMinute)}
                            </span>
                            {event.location ? (
                              <span className="muted">{event.location}</span>
                            ) : null}
                          </span>
                          <button
                            type="button"
                            className="timeline-card__toggle"
                            aria-label={t("week.toggleEvent")}
                            onClick={(clickEvent) => {
                              clickEvent.stopPropagation();
                              toggleEvent(event);
                            }}
                          >
                            {event.status === "DONE" ? (
                              <CircleCheck size={16} />
                            ) : (
                              <Circle size={16} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="timeline-card__delete"
                            aria-label={t("common.delete")}
                            onClick={(clickEvent) => {
                              clickEvent.stopPropagation();
                              deleteEvent.mutate(event.id);
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <section className="surface-band week-comparison-section">
              <div className="section-heading">
                <h3>{t("week.dailyComparison")}</h3>
                <Target size={18} />
              </div>
              <div
                className="comparison-table week-comparison-table"
                role="table"
                aria-label={t("week.dailyComparison")}
              >
                <div className="comparison-row comparison-row--head" role="row">
                  <span role="columnheader">{t("common.date")}</span>
                  <span role="columnheader">{t("review.events")}</span>
                  <span role="columnheader">{t("day.todos")}</span>
                  <span role="columnheader">{t("review.goals")}</span>
                </div>
                {days.map((day) => {
                  const events = eventsByDate.get(day.key) ?? [];
                  const todos = todosByDate.get(day.key) ?? [];
                  const dayGoals = dayPlansByDate.get(day.key)?.goals ?? [];
                  return (
                    <Link
                      className="comparison-row"
                      role="row"
                      to={`/day/${day.key}`}
                      key={day.key}
                    >
                      <strong role="cell">{day.date}</strong>
                      <span role="cell">
                        {completionRatio(
                          events.filter((event) => event.status === "DONE")
                            .length,
                          events.length
                        )}
                      </span>
                      <span role="cell">
                        {completionRatio(
                          todos.filter((todo) => todo.status === "DONE")
                            .length,
                          todos.length
                        )}
                      </span>
                      <span role="cell">
                        {completionRatio(
                          dayGoals.filter((goal) => goal.status === "DONE")
                            .length,
                          dayGoals.length
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </section>

          <aside className="surface-band">
            <div className="section-heading">
              <h2>{t("week.focus")}</h2>
              <GoalIcon size={18} />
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
                size="sm"
                icon={<Plus size={14} />}
                disabled={createGoal.isPending}
              >
                {t("review.addGoal")}
              </Button>
            </form>
            {weekGoals.length > 0 ? (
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
                title={t("week.emptyTitle")}
                description={t("week.emptyDescription")}
              />
            )}

            <div className="section-heading">
              <h3>{t("week.todos")}</h3>
              <CheckCircle2 size={18} />
            </div>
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
                <span className="input-label">{t("week.todoPriority")}</span>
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
              <Button type="submit" size="sm" disabled={createTodo.isPending}>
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
                    className="text-action"
                    onClick={() => openTodoDialog(todo)}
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
                    className="text-action is-complete"
                    onClick={() => openTodoDialog(todo)}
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

            <div className="section-heading">
              <h3>{t("week.reflection")}</h3>
              <NotebookText size={18} />
            </div>
            <Textarea
              label={t("review.reflectionLabel", { scope: t("scope.week") })}
              placeholder={t("review.reflectionPlaceholder")}
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
            />
            <Button
              icon={<NotebookText size={16} />}
              onClick={() => saveReflection.mutate(reflection)}
              disabled={saveReflection.isPending}
            >
              {t("common.save")}
            </Button>
          </aside>
        </div>
      ) : null}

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
              form="week-goal-form"
              icon={<Pencil size={16} />}
            >
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form
          id="week-goal-form"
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
            <Button type="submit" form="todo-form" icon={<Pencil size={16} />}>
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form
          id="todo-form"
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
        open={dialogOpen}
        title={
          editingEvent ? t("week.editEventTitle") : t("week.quickAddTitle")
        }
        description={t("week.quickAddDescription")}
        closeLabel={t("common.close")}
        onClose={() => setDialogOpen(false)}
        footer={
          <>
            {editingEvent ? (
              <Button
                type="button"
                variant="danger"
                icon={<Trash2 size={16} />}
                onClick={() => deleteEvent.mutate(editingEvent.id)}
              >
                {t("common.delete")}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              form="event-form"
              icon={editingEvent ? <Pencil size={16} /> : <Plus size={16} />}
            >
              {t("common.save")}
            </Button>
          </>
        }
      >
        <form
          id="event-form"
          className="page-stack"
          autoComplete="off"
          onSubmit={handleSubmit}
        >
          <Input
            label={t("common.title")}
            placeholder={t("week.titlePlaceholder")}
            value={form.title}
            required
            onChange={(event) =>
              setForm((current) => ({ ...current, title: event.target.value }))
            }
          />
          <div className="two-column-grid">
            <Input
              label={t("common.date")}
              type="date"
              value={form.date}
              required
              onChange={(event) =>
                setForm((current) => ({ ...current, date: event.target.value }))
              }
            />
            <Input
              label={t("week.location")}
              value={form.location}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  location: event.target.value
                }))
              }
            />
            <Input
              label={t("common.start")}
              type="time"
              value={form.start}
              required
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  start: event.target.value
                }))
              }
            />
            <Input
              label={t("common.end")}
              type="time"
              value={form.end}
              required
              onChange={(event) =>
                setForm((current) => ({ ...current, end: event.target.value }))
              }
            />
          </div>
          <Textarea
            label={t("week.notes")}
            value={form.description}
            onChange={(event) =>
              setForm((current) => ({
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
