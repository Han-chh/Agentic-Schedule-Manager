import { useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { Button } from "./Button";
import { ToastContext, type ToastContextValue, type ToastMessage, type ToastType } from "./toast-context";

const toastIcons: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 size={18} />,
  error: <TriangleAlert size={18} />,
  info: <Info size={18} />
};

export function ToastProvider({ children, dismissLabel = "Dismiss" }: { children: ReactNode; dismissLabel?: string }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast: (toast) => {
        const id = crypto.randomUUID();
        setToasts((current) => [...current, { ...toast, id }]);
        window.setTimeout(() => {
          setToasts((current) => current.filter((item) => item.id !== id));
        }, 4200);
      }
    }),
    []
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.type}`}>
            <span className="state-icon">{toastIcons[toast.type]}</span>
            <div>
              <p className="toast-title">{toast.title}</p>
              {toast.message ? <p className="toast-message">{toast.message}</p> : null}
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<X size={14} />}
              aria-label={dismissLabel}
              onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
