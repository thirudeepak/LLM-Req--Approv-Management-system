"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import { ConfirmationDialog } from "@/frontend/components/ConfirmationDialog";
import { EmptyState } from "@/frontend/components/EmptyState";
import {
  FilterDropdown,
  type FilterOption,
} from "@/frontend/components/FilterDropdown";
import { DashboardSkeleton } from "@/frontend/components/LoadingSkeleton";
import { Pagination } from "@/frontend/components/Pagination";
import { RequestForm } from "@/frontend/components/RequestForm";
import { SearchInput } from "@/frontend/components/SearchInput";
import { StatusBadge } from "@/frontend/components/StatusBadge";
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
import type {
  AiExtractedRequest,
  RequestItem,
  RequestStatus,
} from "@/types";

const SORT_OPTIONS: readonly FilterOption<string>[] = [
  { label: "Sort: Updated (Newest)", value: "updated_at:desc" },
  { label: "Sort: Created (Newest)", value: "created_at:desc" },
  { label: "Sort: Title (A–Z)", value: "title:asc" },
  { label: "Sort: Status", value: "status:asc" },
];

export function CreatorDashboardView() {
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

  const [quickPrompt, setQuickPrompt] = useState("");
  const [isQuickExtracting, setIsQuickExtracting] = useState(false);
  const [aiPrefillDraft, setAiPrefillDraft] = useState<{
    sourcePrompt: string;
    extracted: AiExtractedRequest;
  } | null>(null);

  const [editingRequest, setEditingRequest] = useState<RequestItem | null>(null);
  const [confirmState, setConfirmState] = useState<{
    action: "submit" | "cancel";
    request: RequestItem;
  } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const approvedBudgetTotal = useMemo(() => {
    return data.items
      .filter((r) => r.status === "APPROVED" && r.budget !== null)
      .reduce((acc, r) => acc + (r.budget ?? 0), 0);
  }, [data.items]);

  const handleQuickExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quickPrompt.trim().length < 10) {
      showToast({
        variant: "error",
        title: "Describe your request",
        description: "Please enter at least 10 characters for AI extraction.",
      });
      return;
    }

    setIsQuickExtracting(true);
    try {
      const { data: extracted } = await requestsApi.extractFromPrompt(
        quickPrompt.trim()
      );
      setAiPrefillDraft({
        sourcePrompt: quickPrompt.trim(),
        extracted,
      });
      setQuickPrompt("");
    } catch (err) {
      showToast({
        variant: "error",
        title: "AI extraction failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Unable to extract fields.",
      });
    } finally {
      setIsQuickExtracting(false);
    }
  };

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

  const filterPills: Array<{
    label: string;
    value: RequestStatus | "ALL";
    count: number;
  }> = [
    { label: "All", value: "ALL", count: data.summary.total },
    { label: "Drafts", value: "DRAFT", count: data.summary.draft },
    { label: "Submitted", value: "SUBMITTED", count: data.summary.submitted },
    { label: "Approved", value: "APPROVED", count: data.summary.approved },
    { label: "Rejected", value: "REJECTED", count: data.summary.rejected },
    { label: "Cancelled", value: "CANCELLED", count: data.summary.cancelled },
  ];

  const handleSortChange = (val: string) => {
    const [col] = val.split(":");
    if (col && col !== sortBy) {
      handleSort(col);
    } else if (col) {
      handleSort(col);
    }
  };

  return (
    <div className="space-y-6">
      {/* Floating Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline text-3xl font-bold tracking-tight text-light-on-surface">
            Creator Hub
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Draft with natural language, track approvals in real time, and
            inspect immutable audit trails.
          </p>
        </div>

        <Link
          href="/requests/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-light-primary-container px-5 text-sm font-semibold text-white transition-all duration-state-change hover:bg-light-primary active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>New Request</span>
        </Link>
      </header>

      {isLoading && data.items.length === 0 ? (
        <DashboardSkeleton cards={4} />
      ) : (
        <>
          {/* 2026 Bento Hero: AI Natural-Language Composer + Live Pipeline Pulse */}
          <section
            aria-label="AI Quick Draft and Pipeline"
            className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3"
          >
            {/* AI Quick-Draft Bento Card */}
            <article className="flex h-full flex-col justify-between gap-4 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6 lg:col-span-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-95 text-light-primary">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-headline text-lg font-bold text-light-on-surface">
                    AI Draft Extractor
                  </h2>
                  <p className="text-xs text-light-on-surface-variant">
                    Describe your request in plain English to pre-fill category,
                    budget, and priority.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleQuickExtract}
                className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center"
              >
                <label htmlFor="ai-prompt-input" className="sr-only">
                  Describe your request
                </label>
                <input
                  id="ai-prompt-input"
                  type="text"
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  disabled={isQuickExtracting}
                  maxLength={2000}
                  placeholder="e.g., Need $14,800 for Q1 AWS GPU cluster expansion, high priority..."
                  className="h-10 flex-1 rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
                <button
                  type="submit"
                  disabled={isQuickExtracting}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-light-primary-container px-5 text-sm font-semibold text-white transition-all duration-state-change hover:bg-light-primary active:scale-95 disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" />
                  <span>
                    {isQuickExtracting ? "Extracting..." : "Extract Draft"}
                  </span>
                </button>
              </form>
            </article>

            {/* Live Pipeline Pulse Bento Card */}
            <article className="flex h-full flex-col justify-between gap-4 rounded-xl bg-light-primary-container p-5 text-white sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-white/90">
                  Active Pipeline
                </span>
                <TrendingUp className="h-4 w-4 text-white" />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-headline text-4xl font-bold leading-none tabular-nums">
                    {data.summary.submitted}
                  </p>
                  <p className="mt-1 text-xs text-white/85">
                    Awaiting Reviewer
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-semibold tabular-nums">
                    {approvedBudgetTotal > 0
                      ? `$${approvedBudgetTotal.toLocaleString("en-US")}`
                      : `${data.summary.approved} Approved`}
                  </p>
                  <p className="mt-1 text-xs text-white/85">
                    {approvedBudgetTotal > 0
                      ? "Approved (Page)"
                      : "Completed Total"}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-light-primary pt-3 text-[11px] font-semibold text-white/90 tabular-nums">
                <span>{data.summary.draft} Drafts</span>
                <span>{data.summary.approved} Approved</span>
                <span>{data.summary.rejected} Rejected</span>
              </div>
            </article>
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
            aria-label="Filter requests"
            className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center"
          >
            <div
              role="tablist"
              aria-label="Status filter"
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
                placeholder="Filter by ID, title, or category..."
                className="w-full sm:w-64"
              />
              <FilterDropdown
                label="Sort requests"
                value={`${sortBy}:${sortOrder}`}
                options={SORT_OPTIONS}
                onChange={handleSortChange}
              />
            </div>
          </section>

          {/* Fluid Tactile Card-Row Feed */}
          {data.items.length === 0 ? (
            <EmptyState
              title={
                search || status !== "ALL"
                  ? "No matching requests"
                  : "No requests yet"
              }
              description={
                search || status !== "ALL"
                  ? "Try clearing your search query or switching the status filter pill."
                  : "Use the AI Draft Extractor above or create your first request manually."
              }
              action={
                search || status !== "ALL" ? (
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
                ) : (
                  <Link
                    href="/requests/new"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-light-primary-container px-4 text-xs font-semibold text-white hover:bg-light-primary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Request</span>
                  </Link>
                )
              }
            />
          ) : (
            <section aria-label="Request list" className="flex flex-col gap-2.5">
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
                        row.status === "REJECTED"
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

                      {row.status === "REJECTED" && row.rejectionReason ? (
                        <p className="truncate text-xs font-medium text-light-primary">
                          Rejection reason: {row.rejectionReason}
                        </p>
                      ) : (
                        <p className="truncate text-xs text-light-on-surface-variant">
                          {[
                            row.category ?? "General",
                            row.priority ? `${row.priority} Priority` : null,
                            `Updated ${formatDate(row.updatedAt)}`,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      )}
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

                      {row.status === "DRAFT" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingRequest(row)}
                            className="inline-flex h-8 items-center justify-center rounded-full border border-light-outline-variant px-3.5 text-xs font-semibold text-light-on-surface transition-colors hover:border-light-primary hover:text-light-primary"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({ action: "submit", request: row })
                            }
                            className="inline-flex h-8 items-center justify-center rounded-full bg-light-primary-container px-3.5 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95"
                          >
                            Submit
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
                          className="inline-flex h-8 items-center justify-center rounded-full border border-light-outline-variant px-3.5 text-xs font-semibold text-light-primary transition-colors hover:border-light-primary hover:bg-primary-95"
                        >
                          Cancel
                        </button>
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

      {/* AI Quick-Extract Review & Save Modal */}
      {aiPrefillDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-prefill-title"
        >
          <div className="my-8 w-full max-w-2xl overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface shadow-lg">
            <div className="flex items-center justify-between border-b border-light-outline-variant/60 bg-white px-5 py-4">
              <div>
                <h2
                  id="ai-prefill-title"
                  className="font-headline text-base font-bold text-light-on-surface"
                >
                  Review AI-Extracted Draft
                </h2>
                <p className="mt-0.5 text-xs text-light-on-surface-variant">
                  Verify extracted fields and save as Draft when ready.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiPrefillDraft(null)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-light-on-surface-variant hover:bg-primary-95 hover:text-light-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <RequestForm
                mode="create"
                initialPrefill={aiPrefillDraft}
                onCancel={() => setAiPrefillDraft(null)}
                onSuccess={async () => {
                  setAiPrefillDraft(null);
                  await refresh();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Edit Draft Modal */}
      {editingRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-draft-title"
        >
          <div className="my-8 w-full max-w-2xl overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface shadow-lg">
            <div className="flex items-center justify-between border-b border-light-outline-variant/60 bg-white px-5 py-4">
              <div>
                <h2
                  id="edit-draft-title"
                  className="font-headline text-base font-bold text-light-on-surface"
                >
                  Edit Draft Request
                </h2>
                <p className="mt-0.5 font-mono text-xs text-light-on-surface-variant">
                  {formatShortId(editingRequest.id)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRequest(null)}
                aria-label="Close edit dialog"
                className="rounded-full p-1.5 text-light-on-surface-variant hover:bg-primary-95 hover:text-light-primary"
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
