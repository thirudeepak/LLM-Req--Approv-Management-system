import { describe, expect, it } from "vitest";
import { AiExtractionService } from "@/backend/services/ai.service";
import { RequestService } from "@/backend/services/request.service";
import type { LlmExtractionProvider } from "@/lib/ai/extractor";
import type { UserProfile } from "@/types";
import { InMemoryRequestRepository } from "../helpers/in-memory-request.repository";

const CREATOR: UserProfile = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  fullName: "Priya Nair",
  email: "priya@company.com",
  role: "CREATOR",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const REVIEWER: UserProfile = {
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  fullName: "Marcus Vance",
  email: "marcus@company.com",
  role: "REVIEWER",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("E2E RequestFlow Lifecycle", () => {
  it("completes AI extraction -> user review/edit -> Draft -> Submit -> Reject -> History audit", async () => {
    const repo = new InMemoryRequestRepository();
    repo.seedProfile(CREATOR);
    repo.seedProfile(REVIEWER);

    const mockLlm: LlmExtractionProvider = {
      async extractRawJson() {
        return JSON.stringify({
          title: "Development Laptop",
          description: "Laptop required for development and application testing",
          category: "IT Equipment",
          budget: 80000,
          currency: "INR",
          priority: "MEDIUM",
        });
      },
    };

    const aiService = new AiExtractionService(mockLlm, false);
    const requestService = new RequestService(repo);

    // 1. Creator runs AI extraction (does NOT auto-save or auto-submit)
    const extracted = await aiService.extractRequestData(
      CREATOR,
      "I need a laptop for our development team with a budget of 80000 rupees. It is required for development and application testing."
    );
    expect(repo.requests.size).toBe(0);

    // 2. Creator reviews/modifies extracted data and saves as Draft
    const draft = await requestService.createDraft(CREATOR, {
      title: extracted.title,
      description: `${extracted.description} (16GB RAM minimum)`,
      category: extracted.category,
      budget: extracted.budget,
      currency: extracted.currency,
      priority: extracted.priority,
      aiExtractedData: { extracted },
    });
    expect(draft.status).toBe("DRAFT");

    // 3. Reviewer cannot see unpublished Draft in review queue
    const reviewerQueueBeforeSubmit = await requestService.listRequests(
      REVIEWER,
      {
        search: "",
        status: "ALL",
        sortBy: "updated_at",
        sortOrder: "desc",
        page: 1,
        pageSize: 10,
      }
    );
    expect(reviewerQueueBeforeSubmit.total).toBe(0);

    // 4. Creator submits Draft
    const submitted = await requestService.submitRequest(CREATOR, draft.id);
    expect(submitted.status).toBe("SUBMITTED");

    // 5. Reviewer sees it in queue and rejects with reason
    const reviewerQueueAfterSubmit = await requestService.listRequests(
      REVIEWER,
      {
        search: "",
        status: "SUBMITTED",
        sortBy: "submitted_at",
        sortOrder: "desc",
        page: 1,
        pageSize: 10,
      }
    );
    expect(reviewerQueueAfterSubmit.total).toBe(1);

    const rejected = await requestService.rejectRequest(REVIEWER, draft.id, {
      rejectionReason: "Please use standard hardware procurement vendor portal.",
    });
    expect(rejected.status).toBe("REJECTED");

    // 6. Audit trail has complete immutable history
    const history = await requestService.getRequestHistory(CREATOR, draft.id);
    expect(history.map((h) => h.newStatus)).toEqual([
      "DRAFT",
      "SUBMITTED",
      "REJECTED",
    ]);
    expect(history[2].comment).toBe(
      "Please use standard hardware procurement vendor portal."
    );
  });
});
