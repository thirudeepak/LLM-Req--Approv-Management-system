"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Pencil, Send, X } from "lucide-react";
import { ConfirmationDialog } from "@/frontend/components/ConfirmationDialog";
import { SkeletonBlock } from "@/frontend/components/LoadingSkeleton";
import { RequestDetails } from "@/frontend/components/RequestDetails";
import { RequestForm } from "@/frontend/components/RequestForm";
import { useAuth } from "@/frontend/contexts/AuthContext";
import { useToast } from "@/frontend/contexts/ToastContext";
import { ApiClientError } from "@/frontend/services/api-client";
import { requestsApi } from "@/frontend/services/request.api";
import type { RequestItem, RequestStatusHistoryItem } from "@/types";

export function RequestDetailsView({ requestId }: { requestId: string }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [request, setRequest] = useState<RequestItem | null>(null);
  const [history, setHistory] = useState<RequestStatusHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [confirmAction, setConfirmAction] = useState<
    "submit" | "cancel" | "approve" | "reject" | null
  >(null);
  const [isMutating, setIsMutating] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [reqRes, histRes] = await Promise.all([
        requestsApi.getById(requestId),
        requestsApi.getHistory(requestId),
      ]);
      setRequest(reqRes.data);
      setHistory(histRes.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load request details."
      );
    } finally {
      setIsLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirm = async (reason?: string) => {
    if (!request || !confirmAction) return;
    setIsMutating(true);
    try {
      if (confirmAction === "submit") {
        const { message } = await requestsApi.submit(request.id, request.version);
        showToast({ variant: "success", title: message });
      } else if (confirmAction === "cancel") {
        const { message } = await requestsApi.cancel(request.id, request.version);
        showToast({ variant: "success", title: message });
      } else if (confirmAction === "approve") {
        const { message } = await requestsApi.approve(request.id, request.version);
        showToast({ variant: "success", title: message });
      } else if (confirmAction === "reject") {
        const { message } = await requestsApi.reject(
          request.id,
          reason ?? "",
          request.version
        );
        showToast({ variant: "success", title: message });
      }
      setConfirmAction(null);
      await loadData();
    } catch (err) {
      showToast({
        variant: "error",
        title: "Action failed",
        description:
          err instanceof ApiClientError ? err.message : "Operation failed.",
      });
    } finally {
      setIsMutating(false);
    }
  };

  const backHref = user?.role === "REVIEWER" ? "/reviewer" : "/creator";
  const backLabel =
    user?.role === "REVIEWER" ? "Back to Approval Queue" : "Back to Creator Hub";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-7 w-40 rounded-full" />
        <div className="space-y-4 rounded-xl border border-light-outline-variant bg-white p-6">
          <SkeletonBlock className="h-7 w-2/3" />
          <SkeletonBlock className="h-20 w-full" />
          <SkeletonBlock className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="space-y-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-3.5 py-1 text-xs font-semibold text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-light-primary bg-primary-95 p-5 text-sm font-medium text-light-primary"
        >
          {error ?? "Request could not be found."}
        </div>
      </div>
    );
  }

  const isCreatorOwner =
    user?.role === "CREATOR" && request.createdBy === user.id;
  const isReviewer = user?.role === "REVIEWER";

  const actionButtons = (
    <>
      {isCreatorOwner && request.status === "DRAFT" && (
        <>
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-4 text-xs font-semibold text-light-on-surface transition-colors hover:border-light-primary hover:text-light-primary"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{isEditing ? "Close Editor" : "Edit Draft"}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction("submit")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-light-primary-container px-4 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Submit Request</span>
          </button>
        </>
      )}

      {isCreatorOwner &&
        (request.status === "DRAFT" || request.status === "SUBMITTED") && (
          <button
            type="button"
            onClick={() => setConfirmAction("cancel")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-4 text-xs font-semibold text-light-primary transition-colors hover:border-light-primary hover:bg-primary-95"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancel Request</span>
          </button>
        )}

      {isReviewer && request.status === "SUBMITTED" && (
        <>
          <button
            type="button"
            onClick={() => setConfirmAction("approve")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-light-primary-container px-4 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Approve</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction("reject")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-4 text-xs font-semibold text-light-primary transition-colors hover:border-light-primary hover:bg-primary-95"
          >
            <X className="h-3.5 w-3.5" />
            <span>Reject</span>
          </button>
        </>
      )}
    </>
  );

  return (
    <div className="space-y-5">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-3.5 py-1 text-xs font-semibold text-light-on-surface-variant transition-colors hover:border-light-primary hover:text-light-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{backLabel}</span>
      </Link>

      {isEditing && isCreatorOwner && request.status === "DRAFT" ? (
        <RequestForm
          mode="edit"
          initialData={request}
          onCancel={() => setIsEditing(false)}
          onSuccess={async () => {
            setIsEditing(false);
            await loadData();
          }}
        />
      ) : (
        <RequestDetails
          request={request}
          history={history}
          actions={actionButtons}
        />
      )}

      <ConfirmationDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === "submit"
            ? "Submit request for review?"
            : confirmAction === "cancel"
              ? "Cancel this request?"
              : confirmAction === "approve"
                ? "Approve submitted request?"
                : "Reject submitted request?"
        }
        description={
          confirmAction === "submit"
            ? "Once submitted, this request becomes locked for editing and enters the Reviewer approval queue."
            : confirmAction === "cancel"
              ? "Cancelling this request is permanent and cannot be undone."
              : confirmAction === "approve"
                ? "Approving finalizes this request and logs your decision."
                : "Rejecting finalizes this request. Enter a clear rejection reason for the Creator."
        }
        confirmLabel={
          confirmAction === "submit"
            ? "Submit Request"
            : confirmAction === "cancel"
              ? "Confirm Cancellation"
              : confirmAction === "approve"
                ? "Confirm Approval"
                : "Confirm Rejection"
        }
        requireReason={confirmAction === "reject"}
        reasonLabel="Rejection Reason"
        isLoading={isMutating}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />
    </div>
  );
}
