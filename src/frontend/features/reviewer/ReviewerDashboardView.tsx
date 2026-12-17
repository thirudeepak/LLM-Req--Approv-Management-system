"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Layers, Sparkles, XCircle } from "lucide-react";
import { ConfirmationDialog } from "@/frontend/components/ConfirmationDialog";
import { EmptyState } from "@/frontend/components/EmptyState";
import {
  FilterDropdown,
  type FilterOption,
} from "@/frontend/components/FilterDropdown";
import { DashboardSkeleton } from "@/frontend/components/LoadingSkeleton";
import { Pagination } from "@/frontend/components/Pagination";
import { SearchInput } from "@/frontend/components/SearchInput";
import { StatCard } from "@/frontend/components/StatCard";
import { StatusBadge } from "@/frontend/components/StatusBadge";
import { useAuth } from "@/frontend/contexts/AuthContext";
import { useToast } from "@/frontend/contexts/ToastContext";
import { useRequests } from "@/frontend/hooks/useRequests";
import { ApiClientError } from "@/frontend/services/api-client";
import { requestsApi } from "@/frontend/services/request.api";
import { cn } from "@/lib/utils/cn";
import {
  formatCurrency,
  formatDate,
  formatShortId,
} from "@/lib/utils/format";
import type { RequestItem, RequestStatus } from "@/types";

const SORT_OPTIONS: readonly FilterOption<string>[] = [
  { label: "Sort: Submitted (Newest)", value: "submitted_at:desc" },
  { label: "Sort: Title (A–Z)", value: "title:asc" },
  { label: "Sort: Status", value: "status:asc" },
];

export function ReviewerDashboardView() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const {
    data,
    isLoading,
    error,
    search,
    setSearch,
    status,
    setStatus,
    sortBy,
    sortOrder,
    handleSort,
    setPage,
    refresh,
  } = useRequests({ sortBy: "submitted_at", sortOrder: "desc", pageSize: 10 });

  const [reviewDialog, setReviewDialog] = useState<{
    action: "approve" | "reject";
    request: RequestItem;
  } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const handleConfirmReview = async (reason?: string) => {
    if (!reviewDialog) return;
    setIsMutating(true);
    try {
      if (reviewDialog.action === "approve") {
        const { message } = await requestsApi.approve(
          reviewDialog.request.id,
          reviewDialog.request.version
        );
        showToast({ variant: "success", title: message });
      } else {
        const { message } = await requestsApi.reject(
          reviewDialog.request.id,
          reason ?? "",
          reviewDialog.request.version
        );
        showToast({ variant: "success", title: message });
      }
      setReviewDialog(null);
      await refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Review action failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Unable to complete review action.",
      });
    } finally {
      setIsMutating(false);
    }
  };

  const filterPills: Array<{
    label: string;
    value: RequestStatus | "ALL";
    count: number;
  }> = [
    { label: "All", value: "ALL", count: data.summary.total },
    { label: "Pending Review", value: "SUBMITTED", count: data.summary.submitted },
    { label: "Approved", value: "APPROVED", count: data.summary.approved },
    { label: "Rejected", value: "REJECTED", count: data.summary.rejected },
    { label: "Cancelled", value: "CANCELLED", count: data.summary.cancelled },
  ];

  const handleSortChange = (val: string) => {
    const [col] = val.split(":");
    if (col) handleSort(col);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="font-headline text-3xl font-bold tracking-tight text-light-on-surface">
          Approval Queue
        </h1>
        <p className="text-sm text-light-on-surface-variant">
          {user ? `Signed in as ${user.fullName} — ` : ""}Review submitted
          requests, inspect AI-extracted metadata, and record binding approval
          decisions.
        </p>
      </header>

      {isLoading && data.items.length === 0 ? (
        <DashboardSkeleton cards={4} />
      ) : (
        <>
          {/* Stat Cards */}
          <section
            aria-label="Reviewer summary metrics"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <StatCard
              label="Pending Review"
              value={data.summary.submitted}
              hint="Action required"
              highlight
              icon={<Clock className="h-4 w-4" />}
              active={status === "SUBMITTED"}
              onClick={() => setStatus("SUBMITTED")}
            />
            <StatCard
              label="Total Submitted"
              value={data.summary.total}
              icon={<Layers className="h-4 w-4" />}
              active={status === "ALL"}
              onClick={() => setStatus("ALL")}
            />
            <StatCard
              label="Approved"
              value={data.summary.approved}
              icon={<CheckCircle2 className="h-4 w-4" />}
              active={status === "APPROVED"}
              onClick={() => setStatus("APPROVED")}
            />
            <StatCard
              label="Rejected"
              value={data.summary.rejected}
              icon={<XCircle className="h-4 w-4" />}
              active={status === "REJECTED"}
              onClick={() => setStatus("REJECTED")}
            />
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-light-primary bg-primary-95 px-4 py-3 text-xs font-medium text-light-primary"
            >
              {error}
            </div>
          )}

          {/* Segmented Filter Pills & Search */}
          <section
            aria-label="Filter review queue"
            className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center"
          >
            <div
              role="tablist"
              aria-label="Queue status filter"
              className="inline-flex flex-wrap items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest p-1"
            >
              {filterPills.map((pill) => {
                const selected = status === pill.value;
                return (
                  <button
                    key={pill.value}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setStatus(pill.value)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-state-change tabular-nums",
                      selected
                        ? "bg-light-primary-container text-white"
                        : "text-light-on-surface-variant hover:text-light-primary"
                    )}
                  >
                    {pill.label} ({pill.count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search submitted requests..."
                className="w-full sm:w-64"
              />
              <FilterDropdown
                label="Sort review queue"
                value={`${sortBy}:${sortOrder}`}
                options={SORT_OPTIONS}
                onChange={handleSortChange}
              />
            </div>
          </section>

          {/* Fluid Tactile Card-Row Feed */}
          {data.items.length === 0 ? (
            <EmptyState
              title="No requests match your filter"
              description="Submitted requests awaiting review or previously reviewed requests will appear here."
              action={
                (search || status !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatus("ALL");
                    }}
                    className="inline-flex h-9 items-center rounded-full border border-light-outline-variant bg-white px-4 text-xs font-semibold text-light-on-surface hover:border-light-primary hover:text-light-primary"
                  >
                    Reset filters
                  </button>
                )
              }
            />
          ) : (
            <section aria-label="Review queue list" className="flex flex-col gap-2.5">
              {data.items.map((row) => (
                <article
                  key={row.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-4 transition-all duration-surface-enter hover:-translate-y-0.5 hover:border-light-primary md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3 md:items-center">
                    <Link
                      href={`/requests/${row.id}`}
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-medium tabular-nums",
                        row.status === "SUBMITTED"
                          ? "bg-primary-95 text-light-primary"
                          : "bg-light-surface-container-low text-light-on-surface-variant"
                      )}
                    >
                      {formatShortId(row.id)}
                    </Link>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/requests/${row.id}`}
                          className="truncate text-sm font-semibold text-light-on-surface hover:text-light-primary"
                        >
                          {row.title}
                        </Link>
                        {row.aiExtractedData && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-primary-90 bg-primary-95 px-2 py-0.5 text-[11px] font-semibold text-light-primary">
                            <Sparkles className="h-3 w-3" />
                            <span>AI Extracted</span>
                          </span>
                        )}
                      </div>

                      <p className="truncate text-xs text-light-on-surface-variant">
                        {[
                          `By ${row.creator?.fullName ?? "Creator"}`,
                          row.category ?? null,
                          `Submitted ${formatDate(row.submittedAt)}`,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 shrink-0 md:justify-end">
                    <span className="font-mono text-sm font-medium text-light-on-surface tabular-nums">
                      {formatCurrency(row.budget, row.currency)}
                    </span>

                    <StatusBadge status={row.status} />

                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/requests/${row.id}`}
                        className="inline-flex h-8 items-center justify-center rounded-full border border-light-outline-variant px-3.5 text-xs font-semibold text-light-on-surface transition-colors hover:border-light-primary hover:text-light-primary"
                      >
                        Inspect
                      </Link>

                      {row.status === "SUBMITTED" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setReviewDialog({ action: "approve", request: row })
                            }
                            className="inline-flex h-8 items-center justify-center rounded-full bg-light-primary-container px-3.5 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReviewDialog({ action: "reject", request: row })
                            }
                            className="inline-flex h-8 items-center justify-center rounded-full border border-light-outline-variant px-3.5 text-xs font-semibold text-light-primary transition-colors hover:border-light-primary hover:bg-primary-95"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            pageSize={data.pageSize}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Approve / Reject Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(reviewDialog)}
        title={
          reviewDialog?.action === "approve"
            ? "Approve submitted request?"
            : "Reject submitted request?"
        }
        description={
          reviewDialog?.action === "approve"
            ? `Approving "${reviewDialog.request.title}" marks this request as finalized and records your review in the audit ledger.`
            : `Rejecting "${reviewDialog?.request.title}" finalizes the request. Please provide a rejection reason for the Creator.`
        }
        confirmLabel={
          reviewDialog?.action === "approve"
            ? "Confirm Approval"
            : "Confirm Rejection"
        }
        requireReason={reviewDialog?.action === "reject"}
        reasonLabel="Rejection Reason"
        reasonPlaceholder="Explain why this request is being rejected..."
        isLoading={isMutating}
        onConfirm={handleConfirmReview}
        onClose={() => setReviewDialog(null)}
      />
    </div>
  );
}
