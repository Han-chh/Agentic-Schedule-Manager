import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

type DrawerProps = {
  open: boolean;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  onClose: () => void;
};

export function Drawer({ open, title, description, children, footer, closeLabel = "Close", onClose }: DrawerProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={onClose}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="drawer-header">
          <div>
            <h2 id="drawer-title" className="card-title">
              {title}
            </h2>
            {description ? <p className="card-description">{description}</p> : null}
          </div>
          <Button variant="ghost" size="sm" icon={<X size={16} />} aria-label={closeLabel} onClick={onClose} />
        </header>
        <div className="drawer-body">{children}</div>
        {footer ? <footer className="drawer-footer">{footer}</footer> : null}
      </aside>
    </div>
  );
}
