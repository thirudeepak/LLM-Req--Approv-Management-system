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
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-light-outline-variant bg-light-surface-container-low px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-95 text-light-primary">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="mt-3 font-headline text-base font-semibold text-light-on-surface">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-light-on-surface-variant">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
