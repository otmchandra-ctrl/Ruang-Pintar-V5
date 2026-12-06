"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

export interface WorkspaceToastContextValue {
  showToast: (input: Omit<ToastItem, "id"> & { durationMs?: number }) => void;
  success: (title: string, description?: string, durationMs?: number) => void;
  error: (title: string, description?: string, durationMs?: number) => void;
  info: (title: string, description?: string, durationMs?: number) => void;
}

const WorkspaceToastContext = React.createContext<WorkspaceToastContextValue | null>(null);

const DEFAULT_DURATION_MS = 4500;

/**
 * Provides Toastr/SweetAlert2-style floating notifications across all workspace routes.
 */
export function WorkspaceToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = React.useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const showToast = React.useCallback(
    ({
      variant,
      title,
      description,
      durationMs = DEFAULT_DURATION_MS,
    }: Omit<ToastItem, "id"> & { durationMs?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, description }]);

      const timer = setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const value = React.useMemo<WorkspaceToastContextValue>(
    () => ({
      showToast,
      success: (title, description, durationMs) =>
        showToast({ variant: "success", title, description, durationMs }),
      error: (title, description, durationMs) =>
        showToast({ variant: "error", title, description, durationMs }),
      info: (title, description, durationMs) =>
        showToast({ variant: "info", title, description, durationMs }),
    }),
    [showToast]
  );

  return (
    <WorkspaceToastContext.Provider value={value}>
      {children}

      {/* Floating Toastr-style notification stack (top-right) */}
      <div
        aria-live="polite"
        aria-label="Notifikasi sistem"
        className="pointer-events-none fixed top-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5 pl-4"
      >
        {toasts.map((item) => {
          const isSuccess = item.variant === "success";
          const isError = item.variant === "error";

          const borderTone = isSuccess
            ? "border-emerald-200 dark:border-emerald-800/80"
            : isError
              ? "border-rose-200 dark:border-rose-800/80"
              : "border-blue-200 dark:border-blue-800/80";

          const accentBar = isSuccess
            ? "bg-emerald-500"
            : isError
              ? "bg-rose-500"
              : "bg-blue-600";

          const iconBg = isSuccess
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300"
            : isError
              ? "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300"
              : "bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300";

          const Icon = isSuccess ? CheckCircle2 : isError ? AlertCircle : Info;

          return (
            <div
              key={item.id}
              role={isError ? "alert" : "status"}
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${borderTone} bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-[0_14px_40px_rgba(15,23,42,0.16)] p-3.5 pr-9 flex items-start gap-3 transition-all`}
            >
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 ${accentBar}`}
              />
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
              >
                <Icon className="size-4.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                  {item.title}
                </p>
                {item.description && (
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup notifikasi"
                className="absolute top-2.5 right-2.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </WorkspaceToastContext.Provider>
  );
}

const NOOP_TOAST: WorkspaceToastContextValue = {
  showToast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
};

/**
 * Returns global workspace toast triggers; falls back safely to a no-op outside the shell.
 */
export function useWorkspaceToast(): WorkspaceToastContextValue {
  const ctx = React.useContext(WorkspaceToastContext);
  return ctx ?? NOOP_TOAST;
}
