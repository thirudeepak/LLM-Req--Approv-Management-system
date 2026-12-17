import React from "react";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  label: string;
  value: number;
  hint?: string;
  icon?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  active = false,
  onClick,
}: StatCardProps) {
  const interactive = typeof onClick === "function";
  const Component = interactive ? "button" : "div";

  return (
    <Component
      type={interactive ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full flex-col justify-between rounded-md border bg-white p-4 text-left transition-colors",
        active
          ? "border-[#171717] ring-1 ring-[#171717]"
          : "border-[#E5E5E5]",
        interactive && !active && "hover:border-[#A3A3A3] hover:bg-[#FAFAFA]"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#737373]">{label}</span>
        {icon && <span className="text-[#737373]">{icon}</span>}
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-[#171717] tabular-nums">
          {value}
        </span>
        {hint && <span className="text-[11px] text-[#737373]">{hint}</span>}
      </div>
    </Component>
  );
}
