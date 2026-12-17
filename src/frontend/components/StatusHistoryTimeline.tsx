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
      <p className="text-xs text-light-on-surface-variant">
        No status history recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-light-outline-variant pl-5">
      {history.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            className="absolute -left-[25px] top-1.5 h-3 w-3 rounded-full border-2 border-light-primary-container bg-white"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-2">
            {entry.previousStatus ? (
              <>
                <StatusBadge status={entry.previousStatus} />
                <ArrowRight className="h-3.5 w-3.5 text-light-on-surface-variant" />
              </>
            ) : null}
            <StatusBadge status={entry.newStatus} />
            <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
              {formatDateTime(entry.createdAt)}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-light-on-surface-variant">
            Changed by{" "}
            <span className="font-semibold text-light-on-surface">
              {entry.changedByUser?.fullName ?? entry.changedBy}
            </span>
          </p>

          {entry.comment && (
            <p className="mt-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-xs leading-relaxed text-light-on-surface">
              {entry.comment}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
