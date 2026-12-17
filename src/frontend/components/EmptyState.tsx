import React from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#E5E5E5] bg-[#FAFAFA] px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E5E5] bg-white text-[#737373]">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#171717]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#737373]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
