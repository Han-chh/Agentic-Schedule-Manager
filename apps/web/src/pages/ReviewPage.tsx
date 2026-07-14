import { useParams } from "react-router-dom";
import { BarChart3, NotebookPen, Target } from "lucide-react";
import { Button, Card, EmptyState, Textarea } from "../components/ui";

type ReviewPageProps = {
  scope: "week" | "month" | "year";
};

export function ReviewPage({ scope }: ReviewPageProps) {
  const params = useParams();
  const scopeKey = params.weekKey ?? params.monthKey ?? params.year ?? "";

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{scope} review</p>
          <h1 className="page-title">{scopeKey}</h1>
          <p className="page-description">Goals, reflection, and aggregate stats for this scope.</p>
        </div>
        <Button icon={<Target size={16} />}>Add goal</Button>
      </header>

      <div className="workspace-grid">
        <section className="surface-band">
          <div className="section-heading">
            <h2>Goals</h2>
            <Target size={18} />
          </div>
          <EmptyState title="No goals yet" description="Goal editing connects to the API in Phase 9." />
        </section>

        <aside className="surface-band">
          <Card title="Stats" description="Completion and schedule totals will appear here.">
            <ul className="status-list">
              <li className="status-row">
                <span className="status-dot" />
                <span>Events</span>
                <span className="muted">0</span>
              </li>
              <li className="status-row">
                <span className="status-dot status-dot--coral" />
                <span>Todos completed</span>
                <span className="muted">0%</span>
              </li>
            </ul>
          </Card>
          <Card title="Reflection" description="One primary reflection per scope.">
            <Textarea label={`${scope} reflection`} placeholder="Record the review notes." />
            <Button icon={<NotebookPen size={16} />}>Save</Button>
          </Card>
          <Card title="Signals" description="Phase 6 establishes the summary surface.">
            <BarChart3 size={28} />
          </Card>
        </aside>
      </div>
    </div>
  );
}
