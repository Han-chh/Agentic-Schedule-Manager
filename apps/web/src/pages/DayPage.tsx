import { useParams } from "react-router-dom";
import { CheckCircle2, ListChecks, NotebookText } from "lucide-react";
import { Button, Card, EmptyState, Textarea } from "../components/ui";
import { useI18n } from "../i18n";

export function DayPage() {
  const { date = "" } = useParams();
  const { t } = useI18n();

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("day.kicker")}</p>
          <h1 className="page-title">{date}</h1>
          <p className="page-description">{t("day.description")}</p>
        </div>
        <Button variant="secondary">{t("common.backToWeek")}</Button>
      </header>

      <div className="workspace-grid">
        <section className="surface-band">
          <div className="section-heading">
            <h2>{t("day.plan")}</h2>
            <ListChecks size={18} />
          </div>
          <div className="two-column-grid">
            <Card title={t("day.events")} description={t("day.eventsDescription")}>
              <EmptyState title={t("day.noEvents")} description={t("day.noEventsDescription")} />
            </Card>
            <Card title={t("day.todos")} description={t("day.todosDescription")}>
              <ul className="status-list">
                <li className="status-row">
                  <span className="status-dot" />
                  <span>{t("day.sampleTodo")}</span>
                  <CheckCircle2 size={16} />
                </li>
              </ul>
            </Card>
          </div>
        </section>

        <aside className="surface-band">
          <div className="section-heading">
            <h2>{t("day.reflection")}</h2>
            <NotebookText size={18} />
          </div>
          <Textarea label={t("day.reflectionLabel")} placeholder={t("day.reflectionPlaceholder")} />
          <Button>{t("day.saveReflection")}</Button>
        </aside>
      </div>
    </div>
  );
}
