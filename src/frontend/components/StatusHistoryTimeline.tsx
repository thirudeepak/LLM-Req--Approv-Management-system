import React from "react";
import { ArrowRight } from "lucide-react";
import { StatusBadge } from "@/frontend/components/StatusBadge";
import { formatDateTime } from "@/lib/utils/format";
import type { RequestStatusHistoryItem } from "@/types";

export function StatusHistoryTimeline({
  history,
}: {
  history: RequestStatusHistoryItem[];
}) {
  if (history.length === 0) {
    return (
      <p className="text-xs text-[#737373]">No status history recorded yet.</p>
    );
  }

  return (
    <ol className="relative space-y-5 border-l border-[#E5E5E5] pl-5">
      {history.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border border-[#171717] bg-white"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-2">
            {entry.previousStatus ? (
              <>
                <StatusBadge status={entry.previousStatus} />
                <ArrowRight className="h-3.5 w-3.5 text-[#737373]" />
              </>
            ) : null}
            <StatusBadge status={entry.newStatus} />
            <span className="text-xs text-[#737373] tabular-nums">
              {formatDateTime(entry.createdAt)}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-[#525252]">
            Changed by{" "}
            <span className="font-medium text-[#171717]">
              {entry.changedByUser?.fullName ?? entry.changedBy}
            </span>
          </p>

          {entry.comment && (
            <p className="mt-1.5 rounded border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs leading-relaxed text-[#171717]">
              {entry.comment}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
