import React from "react";
import { Sparkles } from "lucide-react";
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
    <div className="space-y-4">
      <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-light-outline-variant/60 pb-5 sm:flex-row sm:items-start">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-light-surface-container-low px-3 py-1 font-mono text-xs font-medium text-light-on-surface-variant">
                {formatShortId(request.id)}
              </span>
              <StatusBadge status={request.status} />
              {request.aiExtractedData && (
                <span className="inline-flex items-center gap-1 rounded-full border border-primary-90 bg-primary-95 px-2.5 py-0.5 text-[11px] font-semibold text-light-primary">
                  <Sparkles className="h-3 w-3" />
                  <span>AI Extracted</span>
                </span>
              )}
              {request.priority && (
                <span className="rounded-full border border-light-outline-variant bg-light-surface px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                  {request.priority} Priority
                </span>
              )}
            </div>
            <h1 className="font-headline text-2xl font-bold tracking-tight text-light-on-surface">
              {request.title}
            </h1>
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>

        <div className="py-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant">
            Description
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-light-on-surface">
            {request.description}
          </p>
        </div>

        {request.status === "REJECTED" && request.rejectionReason && (
          <div className="mb-5 rounded-xl border border-primary-90 bg-primary-95 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-light-primary">
              Rejection Reason
            </p>
            <p className="mt-1 text-sm leading-relaxed text-light-primary">
              {request.rejectionReason}
            </p>
          </div>
        )}

        <dl className="grid grid-cols-1 gap-4 border-t border-light-outline-variant/60 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold text-light-on-surface-variant">
              Creator
            </dt>
            <dd className="mt-1 text-sm font-semibold text-light-on-surface">
              {request.creator?.fullName ?? "—"}
            </dd>
            {request.creator?.email && (
              <dd className="text-xs text-light-on-surface-variant">
                {request.creator.email}
              </dd>
            )}
          </div>

          <div>
            <dt className="text-xs font-semibold text-light-on-surface-variant">
              Created At
            </dt>
            <dd className="mt-1 font-mono text-xs text-light-on-surface tabular-nums">
              {formatDateTime(request.createdAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold text-light-on-surface-variant">
              Submitted At
            </dt>
            <dd className="mt-1 font-mono text-xs text-light-on-surface tabular-nums">
              {formatDateTime(request.submittedAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold text-light-on-surface-variant">
              Category
            </dt>
            <dd className="mt-1 text-sm text-light-on-surface">
              {request.category ?? "—"}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold text-light-on-surface-variant">
              Estimated Budget
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-light-on-surface tabular-nums">
              {formatCurrency(request.budget, request.currency)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold text-light-on-surface-variant">
              Reviewer
            </dt>
            <dd className="mt-1 text-sm font-semibold text-light-on-surface">
              {request.reviewer?.fullName ?? "—"}
            </dd>
            {request.reviewedAt && (
              <dd className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                {formatDateTime(request.reviewedAt)}
              </dd>
            )}
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
        <h2 className="mb-4 font-headline text-base font-bold text-light-on-surface">
          Audit Ledger &amp; Status History
        </h2>
        <StatusHistoryTimeline history={history} />
      </div>
    </div>
  );
}
