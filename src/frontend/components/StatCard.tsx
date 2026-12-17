import React from "react";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  label: string;
  value: number;
  hint?: string;
  icon?: React.ReactNode;
  active?: boolean;
  highlight?: boolean;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  active = false,
  highlight = false,
  onClick,
}: StatCardProps) {
  const interactive = typeof onClick === "function";
  const Component = interactive ? "button" : "div";

  return (
    <Component
      type={interactive ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full flex-col justify-between rounded-xl border p-4 text-left transition-all duration-state-change",
        highlight
          ? "border-light-primary-container bg-light-primary-container text-white"
          : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface",
        active && !highlight && "border-light-primary ring-1 ring-light-primary",
        active && highlight && "ring-2 ring-light-primary ring-offset-2",
        interactive && !highlight && "hover:border-light-primary hover:-translate-y-0.5",
        interactive && highlight && "hover:bg-light-primary hover:-translate-y-0.5"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-xs font-semibold uppercase tracking-wider",
            highlight ? "text-white/90" : "text-light-on-surface-variant"
          )}
        >
          {label}
        </span>
        {icon && (
          <span
            className={cn(
              highlight ? "text-white" : "text-light-primary"
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="font-headline text-3xl font-bold tracking-tight tabular-nums">
          {value}
        </span>
        {hint && (
          <span
            className={cn(
              "text-xs",
              highlight ? "text-white/85" : "text-light-on-surface-variant"
            )}
          >
            {hint}
          </span>
        )}
      </div>
    </Component>
  );
}
