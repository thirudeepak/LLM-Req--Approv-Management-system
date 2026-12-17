import React from "react";
import { Check, Clock, FileText, Slash, X } from "lucide-react";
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
    container: "border-[#D4D4D4] bg-[#F7F7F7] text-[#525252]",
    icon: FileText,
  },
  SUBMITTED: {
    label: "Submitted",
    container: "border-[#A3A3A3] bg-[#EEEEEE] text-[#171717]",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    container: "border-[#171717] bg-[#171717] text-white",
    icon: Check,
  },
  REJECTED: {
    label: "Rejected",
    container: "border-[#262626] bg-[#404040] text-[#FAFAFA]",
    icon: X,
  },
  CANCELLED: {
    label: "Cancelled",
    container: "border-[#E5E5E5] bg-[#FAFAFA] text-[#737373]",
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
        "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium tracking-tight whitespace-nowrap",
        config.container,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}
