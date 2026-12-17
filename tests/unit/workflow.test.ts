import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError } from "@/backend/errors/app-error";
import {
  assertCanTransition,
  assertRequestActionAuthorized,
  canTransition,
} from "@/backend/workflows/request-workflow";
import type { RequestStatus } from "@/types";

const ALL_STATUSES: RequestStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
];

const EXPECTED_VALID_TRANSITIONS = new Set<string>([
  "DRAFT->SUBMITTED",
  "DRAFT->CANCELLED",
  "SUBMITTED->APPROVED",
  "SUBMITTED->REJECTED",
  "SUBMITTED->CANCELLED",
]);

describe("Workflow Engine: canTransition & Authorization", () => {
  it("validates every status pair against the strict workflow matrix", () => {
    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) {
        const expected = EXPECTED_VALID_TRANSITIONS.has(`${from}->${to}`);
        expect(canTransition(from, to)).toBe(expected);
      }
    }
  });

  it("throws ConflictError with INVALID_TRANSITION for disallowed transitions", () => {
    expect(() => assertCanTransition("APPROVED", "CANCELLED")).toThrow(
      ConflictError
    );
    expect(() => assertCanTransition("REJECTED", "APPROVED")).toThrow(
      ConflictError
    );
    expect(() => assertCanTransition("CANCELLED", "SUBMITTED")).toThrow(
      ConflictError
    );
  });

  it("enforces role and ownership boundaries in authorizeRequestAction", () => {
    const creatorA = { id: "creator-a", role: "CREATOR" as const };
    const creatorB = { id: "creator-b", role: "CREATOR" as const };
    const reviewer = { id: "reviewer-1", role: "REVIEWER" as const };

    const draftByA = {
      createdBy: "creator-a",
      status: "DRAFT" as const,
      submittedAt: null,
    };

    const submittedByA = {
      createdBy: "creator-a",
      status: "SUBMITTED" as const,
      submittedAt: "2026-01-01T00:00:00Z",
    };

    // Creator A cannot approve
    expect(() =>
      assertRequestActionAuthorized(creatorA, submittedByA, "APPROVE")
    ).toThrow(ForbiddenError);

    // Creator B cannot view or edit Creator A's request
    expect(() =>
      assertRequestActionAuthorized(creatorB, draftByA, "VIEW")
    ).toThrow(ForbiddenError);
    expect(() =>
      assertRequestActionAuthorized(creatorB, draftByA, "EDIT_DRAFT")
    ).toThrow(ForbiddenError);

    // Reviewer cannot create requests or view unpublished Drafts
    expect(() =>
      assertRequestActionAuthorized(reviewer, null, "CREATE")
    ).toThrow(ForbiddenError);
    expect(() =>
      assertRequestActionAuthorized(reviewer, draftByA, "VIEW")
    ).toThrow(ForbiddenError);

    // Reviewer can view & approve Submitted requests
    expect(() =>
      assertRequestActionAuthorized(reviewer, submittedByA, "VIEW")
    ).not.toThrow();
    expect(() =>
      assertRequestActionAuthorized(reviewer, submittedByA, "APPROVE")
    ).not.toThrow();
  });
});
