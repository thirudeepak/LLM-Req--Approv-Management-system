import { randomUUID } from "crypto";
import { ConflictError, NotFoundError } from "@/backend/errors/app-error";
import type { IRequestRepository } from "@/backend/repositories/request.repository";
import type {
  CreateRequestInput,
  ListRequestsQuery,
  UpdateDraftRequestInput,
} from "@/backend/validations/request.schema";
import { canTransition } from "@/backend/workflows/request-workflow";
import type {
  PaginatedResult,
  RequestItem,
  RequestStatus,
  RequestStatusHistoryItem,
  RequestSummaryCounts,
  UserProfile,
} from "@/types";

export class InMemoryRequestRepository implements IRequestRepository {
  public requests = new Map<string, RequestItem>();
  public history = new Map<string, RequestStatusHistoryItem[]>();
  private profiles = new Map<string, UserProfile>();

  seedProfile(profile: UserProfile) {
    this.profiles.set(profile.id, profile);
  }

  async createDraft(
    actorId: string,
    input: CreateRequestInput
  ): Promise<RequestItem> {
    const now = new Date().toISOString();
    const actor = this.profiles.get(actorId);
    const id = randomUUID();
    const created: RequestItem = {
      id,
      title: input.title,
      description: input.description,
      status: "DRAFT",
      createdBy: actorId,
      creator: actor
        ? { id: actor.id, fullName: actor.fullName, email: actor.email }
        : null,
      createdAt: now,
      updatedAt: now,
      submittedAt: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewer: null,
      rejectionReason: null,
      category: input.category ?? null,
      budget: input.budget ?? null,
      currency: input.currency ?? null,
      priority: input.priority ?? null,
      aiExtractedData: input.aiExtractedData ?? null,
      version: 1,
    };
    this.requests.set(id, created);
    this.history.set(id, [
      {
        id: randomUUID(),
        requestId: id,
        previousStatus: null,
        newStatus: "DRAFT",
        changedBy: actorId,
        changedByUser: created.creator,
        comment: "Request created as Draft",
        createdAt: now,
      },
    ]);
    return structuredClone(created);
  }

  async findById(id: string): Promise<RequestItem | null> {
    const item = this.requests.get(id);
    return item ? structuredClone(item) : null;
  }

  async listForActor(
    actor: Pick<UserProfile, "id" | "role">,
    query: ListRequestsQuery
  ): Promise<PaginatedResult<RequestItem>> {
    const scoped = Array.from(this.requests.values()).filter((req) =>
      actor.role === "CREATOR"
        ? req.createdBy === actor.id
        : req.submittedAt !== null
    );

    const summary: RequestSummaryCounts = {
      total: scoped.length,
      draft: scoped.filter((r) => r.status === "DRAFT").length,
      submitted: scoped.filter((r) => r.status === "SUBMITTED").length,
      approved: scoped.filter((r) => r.status === "APPROVED").length,
      rejected: scoped.filter((r) => r.status === "REJECTED").length,
      cancelled: scoped.filter((r) => r.status === "CANCELLED").length,
    };

    const filtered = scoped.filter((req) => {
      if (query.status !== "ALL" && req.status !== query.status) return false;
      if (query.search) {
        const q = query.search.toLowerCase();
        const hay = `${req.title} ${req.description} ${req.category ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const start = (query.page - 1) * query.pageSize;
    const items = filtered
      .slice(start, start + query.pageSize)
      .map((item) => structuredClone(item));

    return {
      items,
      total: filtered.length,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(filtered.length / query.pageSize)),
      summary,
    };
  }

  async updateDraft(
    id: string,
    input: UpdateDraftRequestInput
  ): Promise<RequestItem> {
    const existing = this.requests.get(id);
    if (!existing) throw new NotFoundError("Request not found");
    if (
      input.expectedVersion !== undefined &&
      existing.version !== input.expectedVersion
    ) {
      throw new ConflictError(
        "Request was updated concurrently",
        "CONCURRENT_MODIFICATION"
      );
    }
    if (existing.status !== "DRAFT") {
      throw new ConflictError("Only Draft requests can be edited", "INVALID_STATE_FOR_EDIT");
    }

    const updated: RequestItem = {
      ...existing,
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      category: input.category !== undefined ? input.category : existing.category,
      budget: input.budget !== undefined ? input.budget : existing.budget,
      currency: input.currency !== undefined ? input.currency : existing.currency,
      priority: input.priority !== undefined ? input.priority : existing.priority,
      version: existing.version + 1,
      updatedAt: new Date().toISOString(),
    };
    this.requests.set(id, updated);
    return structuredClone(updated);
  }

  async transitionStatus(params: {
    requestId: string;
    actorId: string;
    nextStatus: RequestStatus;
    expectedVersion?: number;
    comment?: string | null;
    rejectionReason?: string | null;
  }): Promise<RequestItem> {
    const existing = this.requests.get(params.requestId);
    if (!existing) throw new NotFoundError("Request not found");

    if (
      params.expectedVersion !== undefined &&
      existing.version !== params.expectedVersion
    ) {
      throw new ConflictError(
        "Concurrent modification detected",
        "CONCURRENT_MODIFICATION"
      );
    }

    if (!canTransition(existing.status, params.nextStatus)) {
      throw new ConflictError(
        `Invalid status transition from ${existing.status} to ${params.nextStatus}`,
        "INVALID_TRANSITION"
      );
    }

    const now = new Date().toISOString();
    const actor = this.profiles.get(params.actorId);
    const updated: RequestItem = {
      ...existing,
      status: params.nextStatus,
      submittedAt:
        params.nextStatus === "SUBMITTED" ? now : existing.submittedAt,
      reviewedAt:
        params.nextStatus === "APPROVED" || params.nextStatus === "REJECTED"
          ? now
          : existing.reviewedAt,
      reviewedBy:
        params.nextStatus === "APPROVED" || params.nextStatus === "REJECTED"
          ? params.actorId
          : existing.reviewedBy,
      reviewer:
        params.nextStatus === "APPROVED" || params.nextStatus === "REJECTED"
          ? actor
            ? { id: actor.id, fullName: actor.fullName, email: actor.email }
            : null
          : existing.reviewer,
      rejectionReason:
        params.nextStatus === "REJECTED"
          ? params.rejectionReason ?? null
          : existing.rejectionReason,
      version: existing.version + 1,
      updatedAt: now,
    };

    this.requests.set(params.requestId, updated);
    const currentHistory = this.history.get(params.requestId) ?? [];
    currentHistory.push({
      id: randomUUID(),
      requestId: params.requestId,
      previousStatus: existing.status,
      newStatus: params.nextStatus,
      changedBy: params.actorId,
      changedByUser: actor
        ? { id: actor.id, fullName: actor.fullName, email: actor.email }
        : null,
      comment: params.comment ?? null,
      createdAt: now,
    });
    this.history.set(params.requestId, currentHistory);

    return structuredClone(updated);
  }

  async getHistory(requestId: string): Promise<RequestStatusHistoryItem[]> {
    return structuredClone(this.history.get(requestId) ?? []);
  }
}
