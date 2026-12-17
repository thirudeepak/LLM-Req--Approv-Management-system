"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Clock, Eye, Layers, X } from "lucide-react";
import { ConfirmationDialog } from "@/frontend/components/ConfirmationDialog";
import {
  DataTable,
  type DataTableColumn,
} from "@/frontend/components/DataTable";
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
import { formatDate, formatShortId } from "@/lib/utils/format";
import type { RequestItem, RequestStatus } from "@/types";

const REVIEWER_STATUS_OPTIONS: readonly FilterOption<RequestStatus | "ALL">[] = [
  { label: "All submitted & reviewed", value: "ALL" },
  { label: "Pending Review", value: "SUBMITTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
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

  const columns: DataTableColumn<RequestItem>[] = [
    {
      key: "id",
      header: "Request ID",
      className: "w-32",
      render: (row) => (
        <Link
          href={`/requests/${row.id}`}
          className="font-mono text-xs font-medium text-[#171717] hover:underline"
        >
          {formatShortId(row.id)}
        </Link>
      ),
    },
    {
      key: "title",
      header: "Title",
      sortKey: "title",
      render: (row) => (
        <div className="min-w-0 max-w-xs">
          <Link
            href={`/requests/${row.id}`}
            className="block truncate font-medium text-[#171717] hover:underline"
          >
            {row.title}
          </Link>
          {row.category && (
            <span className="text-xs text-[#737373]">{row.category}</span>
          )}
        </div>
      ),
    },
    {
      key: "createdBy",
      header: "Created By",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#171717]">
            {row.creator?.fullName ?? "—"}
          </p>
          {row.creator?.email && (
            <p className="truncate text-[11px] text-[#737373]">
              {row.creator.email}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "submittedAt",
      header: "Submitted Date",
      sortKey: "submitted_at",
      render: (row) => (
        <span className="text-xs text-[#525252] tabular-nums">
          {formatDate(row.submittedAt)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/requests/${row.id}`}
            className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>View</span>
          </Link>

          {row.status === "SUBMITTED" && (
            <>
              <button
                type="button"
                onClick={() => setReviewDialog({ action: "approve", request: row })}
                className="inline-flex h-8 items-center gap-1 rounded bg-[#171717] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#262626]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewDialog({ action: "reject", request: row })}
                className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E5E5E5] pb-5">
        <h1 className="text-xl font-semibold tracking-tight text-[#171717]">
          Approval Queue{user ? ` — ${user.fullName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-[#737373]">
          Review submitted requests, verify details, and record approval or
          rejection decisions.
        </p>
      </div>

      {isLoading && data.items.length === 0 ? (
        <DashboardSkeleton cards={4} />
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total Submitted"
              value={data.summary.total}
              icon={<Layers className="h-4 w-4" />}
              active={status === "ALL"}
              onClick={() => setStatus("ALL")}
            />
            <StatCard
              label="Pending Approvals"
              value={data.summary.submitted}
              icon={<Clock className="h-4 w-4" />}
              active={status === "SUBMITTED"}
              onClick={() => setStatus("SUBMITTED")}
            />
            <StatCard
              label="Approved"
              value={data.summary.approved}
              icon={<Check className="h-4 w-4" />}
              active={status === "APPROVED"}
              onClick={() => setStatus("APPROVED")}
            />
            <StatCard
              label="Rejected"
              value={data.summary.rejected}
              icon={<X className="h-4 w-4" />}
              active={status === "REJECTED"}
              onClick={() => setStatus("REJECTED")}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#262626] bg-[#FAFAFA] px-4 py-3 text-xs text-[#171717]"
            >
              {error}
            </div>
          )}

          {/* Table Card */}
          <div className="rounded-md border border-[#E5E5E5] bg-white">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E5E5E5] p-4 sm:flex-row sm:items-center">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search submitted requests..."
                className="w-full sm:max-w-xs"
              />
              <FilterDropdown
                label="Filter review queue"
                value={status}
                options={REVIEWER_STATUS_OPTIONS}
                onChange={setStatus}
              />
            </div>

            {data.items.length === 0 ? (
              <div className="p-6">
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
                        className="inline-flex h-8 items-center rounded-md border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-[#171717] hover:bg-[#EEEEEE]"
                      >
                        Reset filters
                      </button>
                    )
                  }
                />
              </div>
            ) : (
              <>
                <DataTable
                  columns={columns}
                  data={data.items}
                  rowKey={(row) => row.id}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                  mobileCardRender={(row) => (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/requests/${row.id}`}
                            className="font-mono text-[11px] text-[#737373] hover:underline"
                          >
                            {formatShortId(row.id)}
                          </Link>
                          <Link
                            href={`/requests/${row.id}`}
                            className="mt-0.5 block truncate text-sm font-medium text-[#171717]"
                          >
                            {row.title}
                          </Link>
                        </div>
                        <StatusBadge status={row.status} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#737373]">
                        <span>{row.creator?.fullName ?? "—"}</span>
                        <span>Submitted {formatDate(row.submittedAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Link
                          href={`/requests/${row.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </Link>
                        {row.status === "SUBMITTED" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewDialog({
                                  action: "approve",
                                  request: row,
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded bg-[#171717] px-2.5 text-xs font-medium text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewDialog({
                                  action: "reject",
                                  request: row,
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717]"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                />
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  totalItems={data.total}
                  pageSize={data.pageSize}
                  onPageChange={setPage}
                />
              </>
            )}
          </div>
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
            ? `Approving "${reviewDialog.request.title}" marks this request as finalized and records your review in the status history.`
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
