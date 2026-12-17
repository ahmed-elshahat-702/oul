"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useSyncExternalStore,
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
const emptySubscribe = () => () => {};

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

const TOAST_STYLES: Record<
  ToastType,
  { badge: string; icon: React.ReactNode }
> = {
  success: {
    badge: "bg-success/15 text-success",
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    ),
  },
  error: {
    badge: "bg-destructive/15 text-destructive",
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    ),
  },
  warning: {
    badge: "bg-warning/15 text-warning",
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  info: {
    badge: "bg-primary-500/15 text-primary-400",
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const isArabic = useSyncExternalStore(
    emptySubscribe,
    () => document.documentElement.lang === "ar",
    () => true,
  );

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
        className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 sm:top-5"
        role="region"
        aria-label={isArabic ? "الإشعارات" : "Notifications"}
      >
        {toasts.map((t) => {
          const style = TOAST_STYLES[t.type];

          return (
            <div
              key={t.id}
              className="anim-toast pointer-events-auto relative flex w-full max-w-md items-start gap-3 overflow-hidden rounded-xl border border-border/70 bg-elevated/95 px-4 py-3 text-sm shadow-oul-lg backdrop-blur-xl"
            >
              {/* Accent edge */}
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 inset-s-0 w-0.5 ${
                  t.type === "success"
                    ? "bg-success"
                    : t.type === "error"
                      ? "bg-destructive"
                      : t.type === "warning"
                        ? "bg-warning"
                        : "bg-primary-400"
                }`}
              />

              {/* Icon badge */}
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${style.badge}`}
                aria-hidden="true"
              >
                {style.icon}
              </span>

              <span className="flex-1 pt-0.5 font-medium leading-snug text-foreground">
                {t.message}
              </span>

              {/* Close button */}
              <button
                onClick={() => removeToast(t.id)}
                className="-me-1 shrink-0 rounded-md p-1 text-muted-foreground transition-colors duration-200 ease-apple hover:bg-muted/60 hover:text-foreground cursor-pointer"
                aria-label={isArabic ? "إغلاق الإشعار" : "Close notification"}
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              {/* Lifetime filament */}
              {t.duration && t.duration > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-px origin-[0%] bg-primary-400/70"
                  style={{
                    animation: `oul-toast-progress ${t.duration}ms linear both`,
                  }}
                />
              )}
            </div>
          );
        })}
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
