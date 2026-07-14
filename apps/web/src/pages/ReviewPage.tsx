import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import {
  BarChart3,
  CheckCircle2,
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
import type { ScopeType } from "@schedule/shared/date/scope";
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
import { useI18n, type TranslationKey } from "../i18n";
import { api, type GoalPayload, type ScopePlan } from "../lib/api";
import type { GoalRecord } from "@schedule/shared/types";

type ReviewPageProps = {
  scope: "week" | "month" | "year";
};

type GoalFormState = {
  title: string;
  description: string;
  status: GoalRecord["status"];
};

const emptyGoalForm: GoalFormState = {
  title: "",
  description: "",
  status: "OPEN"
};

const scopeTypeByRoute: Record<ReviewPageProps["scope"], ScopeType> = {
  week: "WEEKLY",
  month: "MONTHLY",
  year: "YEARLY"
};

const yearComparisonCountStorageKey = "schedule-manager-year-comparison-count";

function getStoredYearComparisonInput(): string {
  if (typeof window === "undefined") {
    return "5";
  }

  const storedValue = window.localStorage.getItem(
    yearComparisonCountStorageKey
  );
  return storedValue && /^[1-9]\d*$/.test(storedValue) ? storedValue : "5";
}

function getComparisonKeys(
  scope: ReviewPageProps["scope"],
  scopeKey: string,
  yearCount = 5
): string[] {
  if (scope === "month" && /^\d{4}-\d{2}$/.test(scopeKey)) {
    const year = scopeKey.slice(0, 4);
    return Array.from(
      { length: 12 },
      (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`
    );
  }

  if (scope === "year" && /^\d{4}$/.test(scopeKey)) {
    const year = Number(scopeKey);
    return Array.from({ length: yearCount }, (_, index) =>
      String(year - yearCount + 1 + index)
    );
  }

  return [];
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

export function ReviewPage({ scope }: ReviewPageProps) {
  const params = useParams();
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [goalForm, setGoalForm] = useState<GoalFormState>(emptyGoalForm);
  const [reflection, setReflection] = useState("");
  const [yearComparisonInput, setYearComparisonInput] = useState(
    getStoredYearComparisonInput
  );
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { showToast } = useToast();
  const scopeKey = params.weekKey ?? params.monthKey ?? params.year ?? "";
  const scopeType = scopeTypeByRoute[scope];
  const scopeLabel = t(`scope.${scope}` as TranslationKey);
  const yearComparisonCount = useMemo(() => {
    const normalized = yearComparisonInput.trim();
    if (!/^[1-9]\d*$/.test(normalized)) {
      return null;
    }
    return Number(normalized);
  }, [yearComparisonInput]);
  const yearComparisonError =
    scope === "year" && yearComparisonCount === null
      ? t("review.yearCountInvalid")
      : "";
  const comparisonKeys = useMemo(() => {
    if (scope === "year" && yearComparisonCount === null) {
      return [];
    }
    return getComparisonKeys(scope, scopeKey, yearComparisonCount ?? 5);
  }, [scope, scopeKey, yearComparisonCount]);
  const shouldShowComparison =
    scope === "year" ? /^\d{4}$/.test(scopeKey) : comparisonKeys.length > 0;

  const reviewQuery = useQuery({
    queryKey: ["scope-plan", scope, scopeKey],
    queryFn: () => api.getScopePlan(scope, scopeKey),
    enabled: Boolean(scopeKey)
  });

  const comparisonQueries = useQueries({
    queries: comparisonKeys.map((key) => ({
      queryKey: ["scope-plan", scope, key],
      queryFn: () => api.getScopePlan(scope, key),
      enabled: comparisonKeys.length > 0
    }))
  });

  const invalidateReview = () =>
    queryClient.invalidateQueries({
      queryKey: ["scope-plan", scope, scopeKey]
    });

  useEffect(() => {
    if (reviewQuery.data) {
      setReflection(reviewQuery.data.reflection?.content ?? "");
    }
  }, [reviewQuery.data]);

  useEffect(() => {
    if (scope === "year" && yearComparisonCount !== null) {
      window.localStorage.setItem(
        yearComparisonCountStorageKey,
        String(yearComparisonCount)
      );
    }
  }, [scope, yearComparisonCount]);

  useEffect(() => {
    if (scope !== "year") {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "[") {
        event.preventDefault();
        setYearComparisonInput((current) =>
          String(Math.max(1, (Number(current) || 1) - 1))
        );
      }

      if (event.key === "]") {
        event.preventDefault();
        setYearComparisonInput((current) => String((Number(current) || 0) + 1));
      }

      if (event.key === "1") {
        event.preventDefault();
        setYearComparisonInput("1");
      }

      if (event.key === "5") {
        event.preventDefault();
        setYearComparisonInput("5");
      }

      if (event.key === "0") {
        event.preventDefault();
        setYearComparisonInput("10");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scope]);

  const createGoal = useMutation({
    mutationFn: api.createGoal,
    onSuccess: () => {
      setGoalTitle("");
      void invalidateReview();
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
      void invalidateReview();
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
    onSuccess: () => void invalidateReview(),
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
      void invalidateReview();
      setGoalDialogOpen(false);
      setEditingGoal(null);
    }
  });

  const saveReflection = useMutation({
    mutationFn: (content: string) =>
      api.setReflection(scopeType, scopeKey, content),
    onSuccess: () => {
      void invalidateReview();
      showToast({ type: "success", title: t("review.reflectionSaved") });
    },
    onError: (error) =>
      showToast({
        type: "error",
        title: t("day.reflectionSaveFailed"),
        message: error.message
      })
  });

  const stats = reviewQuery.data?.stats;
  const todoCompletion = useMemo(() => {
    if (!stats || stats.todoCount === 0) {
      return "0%";
    }
    return `${Math.round((stats.completedTodoCount / stats.todoCount) * 100)}%`;
  }, [stats]);
  const eventCompletion = useMemo(() => {
    if (!stats || stats.eventCount === 0) {
      return "0%";
    }
    return `${Math.round((stats.completedEventCount / stats.eventCount) * 100)}%`;
  }, [stats]);
  const comparisonPlans = useMemo(
    () =>
      comparisonQueries
        .map((query, index) => ({
          key: comparisonKeys[index],
          plan: query.data as ScopePlan | undefined
        }))
        .filter((item): item is { key: string; plan: ScopePlan } =>
          Boolean(item.key && item.plan)
        ),
    [comparisonKeys, comparisonQueries]
  );
  const comparisonLoading = comparisonQueries.some((query) => query.isLoading);
  const goals = reviewQuery.data?.goals ?? [];
  const openGoals = goals.filter((goal) => goal.status !== "DONE");
  const doneGoals = goals.filter((goal) => goal.status === "DONE");

  const handleGoalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = goalTitle.trim();
    if (title) {
      createGoal.mutate({ title, scopeType, scopeKey });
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
          <p className="page-kicker">
            {t("review.kicker", { scope: scopeLabel })}
          </p>
          <h1 className="page-title">{scopeKey}</h1>
          <p className="page-description">{t("review.description")}</p>
        </div>
      </header>

      {reviewQuery.isLoading ? (
        <LoadingState title={t("common.loading")} />
      ) : null}
      {reviewQuery.isError ? (
        <ErrorState
          title={t("review.loadFailed")}
          description={(reviewQuery.error as Error).message}
        />
      ) : null}

      {reviewQuery.data ? (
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
              <Card
                title={t("review.stats")}
                description={t("review.statsDescription")}
              >
                <div className="metric-grid">
                  <div className="metric-tile">
                    <span>{reviewQuery.data.stats.eventCount}</span>
                    <p>{t("review.events")}</p>
                  </div>
                  <div className="metric-tile">
                    <span>{eventCompletion}</span>
                    <p>{t("review.eventsCompleted")}</p>
                  </div>
                  <div className="metric-tile">
                    <span>{todoCompletion}</span>
                    <p>{t("review.todosCompleted")}</p>
                  </div>
                </div>
              </Card>
              <Card
                title={t("review.reflection")}
                description={t("review.reflectionDescription")}
              >
                <Textarea
                  label={t("review.reflectionLabel", { scope: scopeLabel })}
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
              </Card>
              <Card
                title={t("review.signals")}
                description={t("review.signalsDescription")}
              >
                <div className="signal-row">
                  <BarChart3 size={28} />
                  <div>
                    <strong>
                      {reviewQuery.data.startDate} - {reviewQuery.data.endDate}
                    </strong>
                    <p className="muted">
                      {reviewQuery.data.todos.length} {t("day.todos")} /{" "}
                      {reviewQuery.data.events.length} {t("day.events")}
                    </p>
                  </div>
                  <CheckCircle2 size={22} />
                </div>
              </Card>
            </aside>
          </div>

          {shouldShowComparison ? (
            <section className="surface-band">
              <div className="section-heading comparison-heading">
                <div>
                  <h2>
                    {scope === "month"
                      ? t("review.monthComparison")
                      : t("review.yearComparison")}
                  </h2>
                  <p className="muted">
                    {scope === "month"
                      ? t("review.monthComparisonDescription")
                      : t("review.yearComparisonDescription")}
                  </p>
                </div>
                {scope === "year" ? (
                  <div className="comparison-controls">
                    <label className="input-field comparison-count-field">
                      <span className="input-label">
                        {t("review.recentYearCount")}
                      </span>
                      <input
                        aria-invalid={Boolean(yearComparisonError)}
                        autoComplete="off"
                        className="input-control"
                        inputMode="numeric"
                        min={1}
                        pattern="[1-9][0-9]*"
                        step={1}
                        type="number"
                        value={yearComparisonInput}
                        onChange={(event) =>
                          setYearComparisonInput(event.target.value)
                        }
                      />
                      {yearComparisonError ? (
                        <span className="input-error">
                          {yearComparisonError}
                        </span>
                      ) : null}
                    </label>
                  </div>
                ) : (
                  <BarChart3 size={18} />
                )}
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
                  <div
                    className="comparison-row comparison-row--head"
                    role="row"
                  >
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
                        className={`comparison-row ${key === scopeKey ? "comparison-row--active" : ""}`}
                        role="row"
                        to={`/${scope}/${key}`}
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
                          {completedGoals}/{plan.goals.length}{" "}
                          {t("common.done")}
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
          ) : null}
        </>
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
