import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="empty-state">
      <span className="state-icon">
        <Sparkles size={20} />
      </span>
      <div>
        <h3 className="card-title">{title}</h3>
        <p className="card-description">{description}</p>
      </div>
      {action}
    </section>
  );
}
