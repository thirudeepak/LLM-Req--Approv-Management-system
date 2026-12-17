"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { Check, Info, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-md border px-3.5 py-3 shadow-sm",
              toast.variant === "error"
                ? "border-[#262626] bg-[#171717] text-white"
                : "border-[#E5E5E5] bg-white text-[#171717]"
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                toast.variant === "error"
                  ? "border-[#404040] bg-[#262626] text-white"
                  : toast.variant === "success"
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-[#E5E5E5] bg-[#F7F7F7] text-[#171717]"
              )}
            >
              {toast.variant === "success" ? (
                <Check className="h-3 w-3" />
              ) : toast.variant === "error" ? (
                <X className="h-3 w-3" />
              ) : (
                <Info className="h-3 w-3" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-tight">{toast.title}</p>
              {toast.description && (
                <p
                  className={cn(
                    "mt-1 text-xs leading-relaxed",
                    toast.variant === "error" ? "text-[#D4D4D4]" : "text-[#737373]"
                  )}
                >
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className={cn(
                "rounded p-0.5 transition-colors",
                toast.variant === "error"
                  ? "text-[#A3A3A3] hover:text-white"
                  : "text-[#737373] hover:text-[#171717]"
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
