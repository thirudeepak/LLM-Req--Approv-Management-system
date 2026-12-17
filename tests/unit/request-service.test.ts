import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError } from "@/backend/errors/app-error";
import { RequestService } from "@/backend/services/request.service";
import type { UserProfile } from "@/types";
import { InMemoryRequestRepository } from "../helpers/in-memory-request.repository";

const CREATOR_A: UserProfile = {
  id: "11111111-1111-4111-8111-111111111111",
  fullName: "Creator Alpha",
  email: "alpha@company.com",
  role: "CREATOR",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const CREATOR_B: UserProfile = {
  id: "22222222-2222-4222-8222-222222222222",
  fullName: "Creator Beta",
  email: "beta@company.com",
  role: "CREATOR",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const REVIEWER: UserProfile = {
  id: "33333333-3333-4333-8333-333333333333",
  fullName: "Reviewer One",
  email: "reviewer@company.com",
  role: "REVIEWER",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("RequestService Business Rules, RBAC & Concurrency", () => {
  let repo: InMemoryRequestRepository;
  let service: RequestService;

  beforeEach(() => {
    repo = new InMemoryRequestRepository();
    repo.seedProfile(CREATOR_A);
    repo.seedProfile(CREATOR_B);
    repo.seedProfile(REVIEWER);
    service = new RequestService(repo);
  });

  it("1 & 2. Creator can create a Draft and submit it, recording status history", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Development Laptop",
      description: "Laptop required for application development and testing.",
      category: "IT Equipment",
      budget: 80000,
      currency: "INR",
      priority: "MEDIUM",
    });

    expect(draft.status).toBe("DRAFT");
    expect(draft.createdBy).toBe(CREATOR_A.id);

    const submitted = await service.submitRequest(CREATOR_A, draft.id);
    expect(submitted.status).toBe("SUBMITTED");
    expect(submitted.submittedAt).not.toBeNull();

    const history = await service.getRequestHistory(CREATOR_A, draft.id);
    expect(history).toHaveLength(2);
    expect(history[0].newStatus).toBe("DRAFT");
    expect(history[1].previousStatus).toBe("DRAFT");
    expect(history[1].newStatus).toBe("SUBMITTED");
  });

  it("3. Creator cannot approve a submitted request", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Cloud Hosting",
      description: "Monthly cloud infrastructure allocation for staging.",
    });
    await service.submitRequest(CREATOR_A, draft.id);

    await expect(service.approveRequest(CREATOR_A, draft.id)).rejects.toThrow(
      ForbiddenError
    );
  });

  it("4. Reviewer can approve a Submitted request", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Monitor Purchase",
      description: "External 27-inch monitor for workstation ergonomics.",
    });
    const submitted = await service.submitRequest(CREATOR_A, draft.id);
    const approved = await service.approveRequest(REVIEWER, submitted.id);

    expect(approved.status).toBe("APPROVED");
    expect(approved.reviewedBy).toBe(REVIEWER.id);
    expect(approved.reviewedAt).not.toBeNull();
  });

  it("5. Reviewer can reject a Submitted request with a rejection reason", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Conference Travel",
      description: "Flight and hotel booking for annual engineering summit.",
    });
    const submitted = await service.submitRequest(CREATOR_A, draft.id);
    const rejected = await service.rejectRequest(REVIEWER, submitted.id, {
      rejectionReason: "Exceeds Q4 travel budget allocation.",
    });

    expect(rejected.status).toBe("REJECTED");
    expect(rejected.rejectionReason).toBe("Exceeds Q4 travel budget allocation.");
  });

  it("6. Reviewer cannot create requests", async () => {
    await expect(
      service.createDraft(REVIEWER, {
        title: "Unauthorized Draft",
        description: "Reviewers are not permitted to create requests.",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("7. Creator cannot access or modify another Creator's private requests", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Private Request",
      description: "Confidential workstation upgrade request for Creator A.",
    });

    await expect(service.getRequestById(CREATOR_B, draft.id)).rejects.toThrow(
      ForbiddenError
    );
    await expect(
      service.updateDraft(CREATOR_B, draft.id, { title: "Tampered Title" })
    ).rejects.toThrow(ForbiddenError);
    await expect(service.cancelRequest(CREATOR_B, draft.id)).rejects.toThrow(
      ForbiddenError
    );
  });

  it("8. Approved request cannot be cancelled", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Approved Asset",
      description: "Standard software license renewal for engineering team.",
    });
    await service.submitRequest(CREATOR_A, draft.id);
    await service.approveRequest(REVIEWER, draft.id);

    await expect(service.cancelRequest(CREATOR_A, draft.id)).rejects.toThrow(
      ConflictError
    );
  });

  it("9. Rejected request cannot be approved", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Rejected Asset",
      description: "High-cost hardware request without business justification.",
    });
    await service.submitRequest(CREATOR_A, draft.id);
    await service.rejectRequest(REVIEWER, draft.id, {
      rejectionReason: "Missing vendor quote.",
    });

    await expect(service.approveRequest(REVIEWER, draft.id)).rejects.toThrow(
      ConflictError
    );
  });

  it("10. Cancelled request cannot be submitted", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Cancelled Draft",
      description: "Request cancelled prior to submission by the creator.",
    });
    await service.cancelRequest(CREATOR_A, draft.id);

    await expect(service.submitRequest(CREATOR_A, draft.id)).rejects.toThrow(
      ConflictError
    );
  });

  it("14. Concurrent review attempts cannot produce inconsistent status history", async () => {
    const draft = await service.createDraft(CREATOR_A, {
      title: "Concurrent Review Target",
      description: "Testing optimistic concurrency lock under simultaneous review.",
    });
    const submitted = await service.submitRequest(CREATOR_A, draft.id);

    const results = await Promise.allSettled([
      service.approveRequest(REVIEWER, submitted.id, {
        expectedVersion: submitted.version,
      }),
      service.rejectRequest(REVIEWER, submitted.id, {
        rejectionReason: "Competing rejection decision.",
        expectedVersion: submitted.version,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      ConflictError
    );

    const history = await service.getRequestHistory(REVIEWER, submitted.id);
    // DRAFT -> SUBMITTED -> APPROVED (exactly 3 entries, never 4)
    expect(history).toHaveLength(3);
  });
});
