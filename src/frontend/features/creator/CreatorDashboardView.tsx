"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Eye,
  FilePlus2,
  FileText,
  Layers,
  Pencil,
  Send,
  X,
} from "lucide-react";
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
import { RequestForm } from "@/frontend/components/RequestForm";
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

const STATUS_FILTER_OPTIONS: readonly FilterOption<RequestStatus | "ALL">[] = [
  { label: "All statuses", value: "ALL" },
  { label: "Draft", value: "DRAFT" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
];

export function CreatorDashboardView() {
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
  } = useRequests({ sortBy: "updated_at", sortOrder: "desc", pageSize: 10 });

  const [editingRequest, setEditingRequest] = useState<RequestItem | null>(null);
  const [confirmState, setConfirmState] = useState<{
    action: "submit" | "cancel";
    request: RequestItem;
  } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const handleConfirmedAction = async () => {
    if (!confirmState) return;
    setIsMutating(true);
    try {
      if (confirmState.action === "submit") {
        const { message } = await requestsApi.submit(
          confirmState.request.id,
          confirmState.request.version
        );
        showToast({ variant: "success", title: message });
      } else {
        const { message } = await requestsApi.cancel(
          confirmState.request.id,
          confirmState.request.version
        );
        showToast({ variant: "success", title: message });
      }
      setConfirmState(null);
      await refresh();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Action failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Unable to update request status.",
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
      key: "createdAt",
      header: "Created",
      sortKey: "created_at",
      render: (row) => (
        <span className="text-xs text-[#525252] tabular-nums">
          {formatDate(row.createdAt)}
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
      key: "updatedAt",
      header: "Last Updated",
      sortKey: "updated_at",
      render: (row) => (
        <span className="text-xs text-[#525252] tabular-nums">
          {formatDate(row.updatedAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/requests/${row.id}`}
            title="View details"
            className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>View</span>
          </Link>

          {row.status === "DRAFT" && (
            <>
              <button
                type="button"
                onClick={() => setEditingRequest(row)}
                className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmState({ action: "submit", request: row })}
                className="inline-flex h-8 items-center gap-1 rounded bg-[#171717] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#262626]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit</span>
              </button>
            </>
          )}

          {(row.status === "DRAFT" || row.status === "SUBMITTED") && (
            <button
              type="button"
              onClick={() => setConfirmState({ action: "cancel", request: row })}
              className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#525252] transition-colors hover:bg-[#EEEEEE] hover:text-[#171717]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E5E5] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#171717]">
            Welcome back{user ? `, ${user.fullName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-[#737373]">
            Create, track, and manage your operational and procurement requests.
          </p>
        </div>

        <Link
          href="/requests/new"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#171717] px-4 text-sm font-medium text-white transition-colors hover:bg-[#262626]"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>Create Request</span>
        </Link>
      </div>

      {isLoading && data.items.length === 0 ? (
        <DashboardSkeleton cards={5} />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <StatCard
              label="Total Requests"
              value={data.summary.total}
              icon={<Layers className="h-4 w-4" />}
              active={status === "ALL"}
              onClick={() => setStatus("ALL")}
            />
            <StatCard
              label="Draft"
              value={data.summary.draft}
              icon={<FileText className="h-4 w-4" />}
              active={status === "DRAFT"}
              onClick={() => setStatus("DRAFT")}
            />
            <StatCard
              label="Submitted"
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
                placeholder="Search by title, description, or category..."
                className="w-full sm:max-w-xs"
              />
              <div className="flex items-center gap-2">
                <FilterDropdown
                  label="Filter by status"
                  value={status}
                  options={STATUS_FILTER_OPTIONS}
                  onChange={setStatus}
                />
              </div>
            </div>

            {data.items.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title={
                    search || status !== "ALL"
                      ? "No matching requests"
                      : "No requests yet"
                  }
                  description={
                    search || status !== "ALL"
                      ? "Try clearing your search query or switching the status filter."
                      : "Create your first request manually or extract structured fields with AI."
                  }
                  action={
                    search || status !== "ALL" ? (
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
                    ) : (
                      <Link
                        href="/requests/new"
                        className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#171717] px-3.5 text-xs font-medium text-white hover:bg-[#262626]"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        <span>Create Request</span>
                      </Link>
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
                        <span>Created {formatDate(row.createdAt)}</span>
                        <span>Updated {formatDate(row.updatedAt)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Link
                          href={`/requests/${row.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </Link>
                        {row.status === "DRAFT" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingRequest(row)}
                              className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#171717]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({ action: "submit", request: row })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded bg-[#171717] px-2.5 text-xs font-medium text-white"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>Submit</span>
                            </button>
                          </>
                        )}
                        {(row.status === "DRAFT" ||
                          row.status === "SUBMITTED") && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({ action: "cancel", request: row })
                            }
                            className="inline-flex h-8 items-center gap-1 rounded border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#525252]"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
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

      {/* Edit Draft Modal */}
      {editingRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-draft-title"
        >
          <div className="my-8 w-full max-w-2xl rounded-md border border-[#E5E5E5] bg-[#FAFAFA] shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-white px-5 py-4">
              <div>
                <h2
                  id="edit-draft-title"
                  className="text-sm font-semibold text-[#171717]"
                >
                  Edit Draft Request
                </h2>
                <p className="mt-0.5 font-mono text-xs text-[#737373]">
                  {formatShortId(editingRequest.id)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRequest(null)}
                aria-label="Close edit dialog"
                className="rounded p-1 text-[#737373] hover:bg-[#EEEEEE] hover:text-[#171717]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <RequestForm
                mode="edit"
                initialData={editingRequest}
                onCancel={() => setEditingRequest(null)}
                onSuccess={async () => {
                  setEditingRequest(null);
                  await refresh();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Submit / Cancel Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.action === "submit"
            ? "Submit request for review?"
            : "Cancel this request?"
        }
        description={
          confirmState?.action === "submit"
            ? `Once "${confirmState.request.title}" is submitted, it cannot be edited and will be queued for Reviewer approval.`
            : `Cancelling "${confirmState?.request.title}" is permanent and cannot be reopened.`
        }
        confirmLabel={
          confirmState?.action === "submit"
            ? "Submit Request"
            : "Confirm Cancellation"
        }
        isLoading={isMutating}
        onConfirm={handleConfirmedAction}
        onClose={() => setConfirmState(null)}
      />
    </div>
  );
}
