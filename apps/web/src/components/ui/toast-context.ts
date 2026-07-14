import { createContext } from "react";

export type ToastType = "success" | "error" | "info";

export type ToastMessage = {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
};

export type ToastContextValue = {
  showToast: (toast: Omit<ToastMessage, "id">) => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);
