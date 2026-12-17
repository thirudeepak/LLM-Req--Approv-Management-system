import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedError } from "@/backend/errors/app-error";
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

const REVIEWER: UserProfile = {
  id: "33333333-3333-4333-8333-333333333333",
  fullName: "Reviewer One",
  email: "reviewer@company.com",
  role: "REVIEWER",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const mockState = vi.hoisted(() => ({
  currentActor: null as UserProfile | null,
  repo: null as InMemoryRequestRepository | null,
}));

vi.mock("@/backend/middleware/auth.middleware", () => ({
  requireAuth: vi.fn(async () => {
    if (!mockState.currentActor) {
      throw new UnauthorizedError("Authentication required");
    }
    return mockState.currentActor;
  }),
  requireRole: vi.fn(),
}));

vi.mock("@/backend/repositories/request.repository", async () => {
  const actual = await vi.importActual<
    typeof import("@/backend/repositories/request.repository")
  >("@/backend/repositories/request.repository");
  const { InMemoryRequestRepository: MemRepo } = await import(
    "../helpers/in-memory-request.repository"
  );
  const instance = new MemRepo();
  mockState.repo = instance;
  return {
    ...actual,
    requestRepository: instance,
  };
});

// Import route handlers after mocks are registered
import { POST as createRequest, GET as listRequests } from "@/app/api/requests/route";
import { PATCH as updateRequest, GET as getRequest } from "@/app/api/requests/[id]/route";
import { PATCH as submitRequest } from "@/app/api/requests/[id]/submit/route";
import { PATCH as approveRequest } from "@/app/api/requests/[id]/approve/route";
import { PATCH as rejectRequest } from "@/app/api/requests/[id]/reject/route";
import { PATCH as cancelRequest } from "@/app/api/requests/[id]/cancel/route";
import { GET as getHistory } from "@/app/api/requests/[id]/history/route";
import { POST as aiExtract } from "@/app/api/ai/extract/route";

describe("API Route Handlers Integration (HTTP status codes & contracts)", () => {
  beforeEach(() => {
    const repo = mockState.repo!;
    repo.requests.clear();
    repo.history.clear();
    repo.seedProfile(CREATOR_A);
    repo.seedProfile(REVIEWER);
    mockState.currentActor = CREATOR_A;
  });

  it("12. returns 401 when unauthenticated", async () => {
    mockState.currentActor = null;
    const req = new NextRequest("http://localhost/api/requests", {
      method: "GET",
    });
    const res = await listRequests(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).toMatchObject({
      success: false,
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("11. rejects invalid inputs, unauthorized properties (status), malformed JSON, and invalid UUIDs with 400", async () => {
    // Missing/short title & description
    const invalidPayload = new NextRequest("http://localhost/api/requests", {
      method: "POST",
      body: JSON.stringify({ title: "Hi", description: "short" }),
    });
    const res1 = await createRequest(invalidPayload);
    expect(res1.status).toBe(400);

    // Unauthorized property `status` injected by client
    const statusInjection = new NextRequest("http://localhost/api/requests", {
      method: "POST",
      body: JSON.stringify({
        title: "Valid Title",
        description: "Valid description with enough characters.",
        status: "APPROVED",
      }),
    });
    const res2 = await createRequest(statusInjection);
    expect(res2.status).toBe(400);

    // Malformed JSON
    const malformed = new NextRequest("http://localhost/api/requests", {
      method: "POST",
      body: "{bad json",
    });
    const res3 = await createRequest(malformed);
    expect(res3.status).toBe(400);

    // Invalid UUID path parameter
    const badUuidRes = await getRequest(
      new NextRequest("http://localhost/api/requests/not-a-uuid"),
      { params: Promise.resolve({ id: "not-a-uuid" }) }
    );
    expect(badUuidRes.status).toBe(400);
  });

  it("executes full HTTP lifecycle with strict RBAC and 403/409 protections", async () => {
    // Creator creates Draft -> 201
    const createRes = await createRequest(
      new NextRequest("http://localhost/api/requests", {
        method: "POST",
        body: JSON.stringify({
          title: "Enterprise IDE Licenses",
          description: "Annual JetBrains license renewal for 12 developers.",
          category: "Software License",
          budget: 2400,
          currency: "USD",
          priority: "HIGH",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const createdBody = await createRes.json();
    expect(createdBody.success).toBe(true);
    const requestId = createdBody.data.id as string;

    // Creator edits Draft -> 200
    const editRes = await updateRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}`, {
        method: "PATCH",
        body: JSON.stringify({ budget: 2600 }),
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(editRes.status).toBe(200);

    // Creator submits Draft -> 200
    const submitRes = await submitRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}/submit`, {
        method: "PATCH",
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(submitRes.status).toBe(200);

    // Creator cannot approve their own request -> 403
    const creatorApproveRes = await approveRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}/approve`, {
        method: "PATCH",
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(creatorApproveRes.status).toBe(403);

    // Reviewer rejects without reason -> 400
    mockState.currentActor = REVIEWER;
    const emptyRejectRes = await rejectRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejectionReason: "" }),
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(emptyRejectRes.status).toBe(400);

    // Reviewer approves -> 200
    const approveRes = await approveRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}/approve`, {
        method: "PATCH",
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(approveRes.status).toBe(200);

    // Attempting second review transition on Approved request -> 409
    const doubleRejectRes = await rejectRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejectionReason: "Too late" }),
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(doubleRejectRes.status).toBe(409);

    // History contains DRAFT -> SUBMITTED -> APPROVED
    const historyRes = await getHistory(
      new NextRequest(`http://localhost/api/requests/${requestId}/history`),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(historyRes.status).toBe(200);
    const historyBody = await historyRes.json();
    expect(historyBody.data).toHaveLength(3);
    expect(historyBody.data.map((h: { newStatus: string }) => h.newStatus)).toEqual([
      "DRAFT",
      "SUBMITTED",
      "APPROVED",
    ]);
  });

  it("supports Creator cancellation of Draft and blocks Reviewer from AI extract", async () => {
    const createRes = await createRequest(
      new NextRequest("http://localhost/api/requests", {
        method: "POST",
        body: JSON.stringify({
          title: "Office Ergonomic Chair",
          description: "Adjustable lumbar chair for new engineering hire.",
        }),
      })
    );
    const created = await createRes.json();
    const requestId = created.data.id as string;

    const cancelRes = await cancelRequest(
      new NextRequest(`http://localhost/api/requests/${requestId}/cancel`, {
        method: "PATCH",
      }),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(cancelRes.status).toBe(200);
    const cancelBody = await cancelRes.json();
    expect(cancelBody.data.status).toBe("CANCELLED");

    mockState.currentActor = REVIEWER;
    const aiRes = await aiExtract(
      new NextRequest("http://localhost/api/ai/extract", {
        method: "POST",
        body: JSON.stringify({
          prompt: "Need a new laptop for engineering team with 80000 INR budget",
        }),
      })
    );
    expect(aiRes.status).toBe(403);
  });
});
