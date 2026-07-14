import { useParams } from "react-router-dom";
import { BarChart3, NotebookPen, Target } from "lucide-react";
import { Button, Card, EmptyState, Textarea } from "../components/ui";
import { useI18n, type TranslationKey } from "../i18n";

type ReviewPageProps = {
  scope: "week" | "month" | "year";
};

export function ReviewPage({ scope }: ReviewPageProps) {
  const params = useParams();
  const { t } = useI18n();
  const scopeKey = params.weekKey ?? params.monthKey ?? params.year ?? "";
  const scopeLabel = t(`scope.${scope}` as TranslationKey);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("review.kicker", { scope: scopeLabel })}</p>
          <h1 className="page-title">{scopeKey}</h1>
          <p className="page-description">{t("review.description")}</p>
        </div>
        <Button icon={<Target size={16} />}>{t("review.addGoal")}</Button>
      </header>

      <div className="workspace-grid">
        <section className="surface-band">
          <div className="section-heading">
            <h2>{t("review.goals")}</h2>
            <Target size={18} />
          </div>
          <EmptyState title={t("review.noGoals")} description={t("review.noGoalsDescription")} />
        </section>

        <aside className="surface-band">
          <Card title={t("review.stats")} description={t("review.statsDescription")}>
            <ul className="status-list">
              <li className="status-row">
                <span className="status-dot" />
                <span>{t("review.events")}</span>
                <span className="muted">0</span>
              </li>
              <li className="status-row">
                <span className="status-dot status-dot--coral" />
                <span>{t("review.todosCompleted")}</span>
                <span className="muted">0%</span>
              </li>
            </ul>
          </Card>
          <Card title={t("review.reflection")} description={t("review.reflectionDescription")}>
            <Textarea
              label={t("review.reflectionLabel", { scope: scopeLabel })}
              placeholder={t("review.reflectionPlaceholder")}
            />
            <Button icon={<NotebookPen size={16} />}>{t("common.save")}</Button>
          </Card>
          <Card title={t("review.signals")} description={t("review.signalsDescription")}>
            <BarChart3 size={28} />
          </Card>
        </aside>
      </div>
    </div>
  );
}
