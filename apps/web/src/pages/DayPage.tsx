import { useParams } from "react-router-dom";
import { CheckCircle2, ListChecks, NotebookText } from "lucide-react";
import { Button, Card, EmptyState, Textarea } from "../components/ui";

export function DayPage() {
  const { date = "" } = useParams();

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">Daily workspace</p>
          <h1 className="page-title">{date}</h1>
          <p className="page-description">Events, todos, goals, reflection, and completion stats.</p>
        </div>
        <Button variant="secondary">Back to week</Button>
      </header>

      <div className="workspace-grid">
        <section className="surface-band">
          <div className="section-heading">
            <h2>Plan</h2>
            <ListChecks size={18} />
          </div>
          <div className="two-column-grid">
            <Card title="Events" description="Time-blocked work for the selected date.">
              <EmptyState title="No events" description="Event creation lands in Phase 7." />
            </Card>
            <Card title="Todos" description="Untimed tasks attached to this day.">
              <ul className="status-list">
                <li className="status-row">
                  <span className="status-dot" />
                  <span>Draft day detail layout</span>
                  <CheckCircle2 size={16} />
                </li>
              </ul>
            </Card>
          </div>
        </section>

        <aside className="surface-band">
          <div className="section-heading">
            <h2>Reflection</h2>
            <NotebookText size={18} />
          </div>
          <Textarea label="Daily reflection" placeholder="What worked today?" />
          <Button>Save reflection</Button>
        </aside>
      </div>
    </div>
  );
}
