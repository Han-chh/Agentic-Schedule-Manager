import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

type ErrorStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function ErrorState({ title, description, action }: ErrorStateProps) {
  return (
    <section className="error-state" role="alert">
      <span className="state-icon">
        <TriangleAlert size={20} />
      </span>
      <div>
        <h3 className="card-title">{title}</h3>
        <p className="card-description">{description}</p>
      </div>
      {action}
    </section>
  );
}
