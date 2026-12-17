import React from "react";
import { CheckCircle2, Clock, FileEdit, Slash, XCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { RequestStatus } from "@/types";

const STATUS_STYLES: Record<
  RequestStatus,
  {
    label: string;
    container: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  DRAFT: {
    label: "Draft",
    container:
      "border-light-outline-variant bg-light-surface-container text-light-on-surface",
    icon: FileEdit,
  },
  SUBMITTED: {
    label: "Submitted",
    container: "border-primary-90 bg-primary-95 text-light-primary",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    container:
      "border-light-inverse-surface bg-light-inverse-surface text-light-inverse-on-surface",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    container:
      "border-light-primary-container bg-light-primary-container text-light-on-primary-container",
    icon: XCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    container:
      "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant",
    icon: Slash,
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: RequestStatus;
  className?: string;
}) {
  const config = STATUS_STYLES[status];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight whitespace-nowrap",
        config.container,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}
