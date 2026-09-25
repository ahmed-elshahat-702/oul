"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";

type ToastType = "success" | "error" | "info" | "warning";

export type Toast = {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
};

type ToastContextType = {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

// Global emitter so toast can be called from non-component utilities if needed
let globalToast: ToastContextType | null = null;

export const toast = {
  success: (message: string, duration?: number) =>
    globalToast?.success(message, duration),
  error: (message: string, duration?: number) =>
    globalToast?.error(message, duration),
  info: (message: string, duration?: number) =>
    globalToast?.info(message, duration),
  warning: (message: string, duration?: number) =>
    globalToast?.warning(message, duration),
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", duration = 3500) => {
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: Toast = { id, type, message, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast],
  );

  const success = useCallback(
    (msg: string, dur?: number) => showToast(msg, "success", dur),
    [showToast],
  );
  const error = useCallback(
    (msg: string, dur?: number) => showToast(msg, "error", dur),
    [showToast],
  );
  const info = useCallback(
    (msg: string, dur?: number) => showToast(msg, "info", dur),
    [showToast],
  );
  const warning = useCallback(
    (msg: string, dur?: number) => showToast(msg, "warning", dur),
    [showToast],
  );

  const value = useMemo(
    () => ({ showToast, success, error, info, warning }),
    [showToast, success, error, info, warning],
  );

  useEffect(() => {
    globalToast = value;
    return () => {
      globalToast = null;
    };
  }, [value]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Toast container */}
      <div
        className="fixed top-5 inset-x-0 z-50 flex flex-col items-center gap-2 pointer-events-none px-4"
        role="region"
        aria-label="Notifications"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all transform animate-in fade-in slide-in-from-top-4 duration-200 max-w-md w-full ${
              t.type === "success"
                ? "bg-green-50 text-green-900 border-green-200 dark:bg-green-950/80 dark:text-green-200 dark:border-green-800"
                : t.type === "error"
                ? "bg-red-50 text-red-900 border-red-200 dark:bg-red-950/80 dark:text-red-200 dark:border-red-800"
                : t.type === "warning"
                ? "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800"
                : "bg-card text-foreground border-border dark:bg-zinc-900"
            }`}
          >
            {/* Icon */}
            <span className="shrink-0 text-base">
              {t.type === "success" && "✓"}
              {t.type === "error" && "✕"}
              {t.type === "warning" && "⚠"}
              {t.type === "info" && "ℹ"}
            </span>

            <span className="flex-1 leading-snug">{t.message}</span>

            {/* Close button */}
            <button
              onClick={() => removeToast(t.id)}
              className="shrink-0 opacity-60 hover:opacity-100 transition-opacity text-sm p-1"
              aria-label="Close notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return toast;
  }
  return context;
}
