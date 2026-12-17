import { ConflictError, ForbiddenError } from "@/backend/errors/app-error";
import type { RequestItem, RequestStatus, UserProfile } from "@/types";

export const ALLOWED_TRANSITIONS: Readonly<Record<RequestStatus, readonly RequestStatus[]>> = {
  DRAFT: ["SUBMITTED", "CANCELLED"],
  SUBMITTED: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: [],
  REJECTED: [],
  CANCELLED: [],
};

export const TERMINAL_STATUSES: readonly RequestStatus[] = [
  "APPROVED",
  "REJECTED",
  "CANCELLED",
];

/**
 * Centralized workflow transition validator.
 * Every status transition across the entire system MUST pass through this function.
 */
export function canTransition(
  currentStatus: RequestStatus,
  nextStatus: RequestStatus
): boolean {
  const allowedTargets = ALLOWED_TRANSITIONS[currentStatus];
  if (!allowedTargets) return false;
  return allowedTargets.includes(nextStatus);
}

export function assertCanTransition(
  currentStatus: RequestStatus,
  nextStatus: RequestStatus
): void {
  if (!canTransition(currentStatus, nextStatus)) {
    throw new ConflictError(
      `Invalid status transition from ${currentStatus} to ${nextStatus}`,
      "INVALID_TRANSITION"
    );
  }
}

export type WorkflowAction =
  | "CREATE"
  | "VIEW"
  | "EDIT_DRAFT"
  | "SUBMIT"
  | "APPROVE"
  | "REJECT"
  | "CANCEL"
  | "VIEW_HISTORY";

export interface AuthorizationResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Centralized role and ownership authorization check.
 * Always evaluated server-side using trusted database profile & request data.
 */
export function authorizeRequestAction(
  actor: Pick<UserProfile, "id" | "role">,
  request: Pick<RequestItem, "createdBy" | "status" | "submittedAt"> | null,
  action: WorkflowAction
): AuthorizationResult {
  if (action === "CREATE") {
    return actor.role === "CREATOR"
      ? { allowed: true }
      : { allowed: false, reason: "Only Creators can create requests" };
  }

  if (!request) {
    return { allowed: false, reason: "Request context is required" };
  }

  const isOwner = request.createdBy === actor.id;

  switch (action) {
    case "VIEW":
    case "VIEW_HISTORY": {
      if (actor.role === "CREATOR") {
        return isOwner
          ? { allowed: true }
          : { allowed: false, reason: "Creators can only view their own requests" };
      }
      if (actor.role === "REVIEWER") {
        return request.submittedAt !== null || request.status !== "DRAFT"
          ? { allowed: true }
          : { allowed: false, reason: "Reviewers cannot access unpublished Draft requests" };
      }
      return { allowed: false, reason: "Unauthorized role" };
    }

    case "EDIT_DRAFT": {
      if (actor.role !== "CREATOR") {
        return { allowed: false, reason: "Only Creators can edit requests" };
      }
      if (!isOwner) {
        return { allowed: false, reason: "Creators can only edit their own requests" };
      }
      return { allowed: true };
    }

    case "SUBMIT":
    case "CANCEL": {
      if (actor.role !== "CREATOR") {
        return {
          allowed: false,
          reason: `Only Creators can ${action.toLowerCase()} requests`,
        };
      }
      if (!isOwner) {
        return {
          allowed: false,
          reason: `Creators can only ${action.toLowerCase()} their own requests`,
        };
      }
      return { allowed: true };
    }

    case "APPROVE":
    case "REJECT": {
      if (actor.role !== "REVIEWER") {
        return {
          allowed: false,
          reason: `Only Reviewers can ${action.toLowerCase()} requests`,
        };
      }
      return { allowed: true };
    }

    default:
      return { allowed: false, reason: "Unsupported workflow action" };
  }
}

export function assertRequestActionAuthorized(
  actor: Pick<UserProfile, "id" | "role">,
  request: Pick<RequestItem, "createdBy" | "status" | "submittedAt"> | null,
  action: WorkflowAction
): void {
  const result = authorizeRequestAction(actor, request, action);
  if (!result.allowed) {
    throw new ForbiddenError(result.reason ?? "Forbidden");
  }
}
