import type { ReactNode } from "react";

type CardProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
};

export function Card({ title, description, action, children }: CardProps) {
  return (
    <article className="card">
      {title || action ? (
        <header className="card-header">
          <div>
            {title ? <h3 className="card-title">{title}</h3> : null}
            {description ? <p className="card-description">{description}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </article>
  );
}
