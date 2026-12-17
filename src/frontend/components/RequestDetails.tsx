import React from "react";
import { StatusBadge } from "@/frontend/components/StatusBadge";
import { StatusHistoryTimeline } from "@/frontend/components/StatusHistoryTimeline";
import {
  formatCurrency,
  formatDateTime,
  formatShortId,
} from "@/lib/utils/format";
import type { RequestItem, RequestStatusHistoryItem } from "@/types";

interface RequestDetailsProps {
  request: RequestItem;
  history: RequestStatusHistoryItem[];
  actions?: React.ReactNode;
}

export function RequestDetails({
  request,
  history,
  actions,
}: RequestDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="rounded-md border border-[#E5E5E5] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5E5E5] pb-5 sm:flex-row sm:items-start">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs text-[#737373]">
                {formatShortId(request.id)}
              </span>
              <StatusBadge status={request.status} />
              {request.priority && (
                <span className="rounded border border-[#E5E5E5] bg-[#FAFAFA] px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-[#525252]">
                  {request.priority} Priority
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#171717]">
              {request.title}
            </h1>
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="py-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[#737373]">
            Description
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#171717]">
            {request.description}
          </p>
        </div>

        {/* Rejection Reason Banner */}
        {request.status === "REJECTED" && request.rejectionReason && (
          <div className="mb-5 rounded-md border border-[#262626] bg-[#FAFAFA] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
              Rejection Reason
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#171717]">
              {request.rejectionReason}
            </p>
          </div>
        )}

        {/* Metadata Grid */}
        <dl className="grid grid-cols-1 gap-4 border-t border-[#E5E5E5] pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-[#737373]">Creator</dt>
            <dd className="mt-1 text-sm font-medium text-[#171717]">
              {request.creator?.fullName ?? "—"}
            </dd>
            {request.creator?.email && (
              <dd className="text-xs text-[#737373]">{request.creator.email}</dd>
            )}
          </div>

          <div>
            <dt className="text-xs text-[#737373]">Created At</dt>
            <dd className="mt-1 text-sm text-[#171717] tabular-nums">
              {formatDateTime(request.createdAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#737373]">Submitted At</dt>
            <dd className="mt-1 text-sm text-[#171717] tabular-nums">
              {formatDateTime(request.submittedAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#737373]">Category</dt>
            <dd className="mt-1 text-sm text-[#171717]">
              {request.category ?? "—"}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#737373]">Estimated Budget</dt>
            <dd className="mt-1 text-sm font-medium text-[#171717] tabular-nums">
              {formatCurrency(request.budget, request.currency)}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#737373]">Reviewer</dt>
            <dd className="mt-1 text-sm text-[#171717]">
              {request.reviewer?.fullName ?? "—"}
            </dd>
            {request.reviewedAt && (
              <dd className="text-xs text-[#737373] tabular-nums">
                {formatDateTime(request.reviewedAt)}
              </dd>
            )}
          </div>
        </dl>
      </div>

      {/* Status History Timeline */}
      <div className="rounded-md border border-[#E5E5E5] bg-white p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-semibold text-[#171717]">
          Status History
        </h2>
        <StatusHistoryTimeline history={history} />
      </div>
    </div>
  );
}
