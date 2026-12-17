import { ConflictError, ForbiddenError, NotFoundError, BadRequestError } from "@/backend/errors/app-error";
import type { CreateRequestInput, ListRequestsQuery, UpdateDraftRequestInput } from "@/backend/validations/request.schema";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  PaginatedResult,
  RequestCreatorSummary,
  RequestItem,
  RequestPriority,
  RequestStatus,
  RequestStatusHistoryItem,
  RequestSummaryCounts,
  UserProfile,
} from "@/types";

interface ProfileSummaryRow {
  id: string;
  full_name: string;
  email: string;
}

interface RequestRow {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  category: string | null;
  budget: number | string | null;
  currency: string | null;
  priority: RequestPriority | null;
  ai_extracted_data: Record<string, unknown> | null;
  version: number;
  creator?: ProfileSummaryRow | ProfileSummaryRow[] | null;
  reviewer?: ProfileSummaryRow | ProfileSummaryRow[] | null;
}

interface HistoryRow {
  id: string;
  request_id: string;
  previous_status: RequestStatus | null;
  new_status: RequestStatus;
  changed_by: string;
  comment: string | null;
  created_at: string;
  actor?: ProfileSummaryRow | ProfileSummaryRow[] | null;
}

function unwrapRelation(
  rel: ProfileSummaryRow | ProfileSummaryRow[] | null | undefined
): RequestCreatorSummary | null {
  if (!rel) return null;
  const row = Array.isArray(rel) ? rel[0] : rel;
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
  };
}

function mapRequestRow(row: RequestRow): RequestItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    createdBy: row.created_by,
    creator: unwrapRelation(row.creator),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    reviewedBy: row.reviewed_by,
    reviewer: unwrapRelation(row.reviewer),
    rejectionReason: row.rejection_reason,
    category: row.category,
    budget: row.budget !== null && row.budget !== undefined ? Number(row.budget) : null,
    currency: row.currency,
    priority: row.priority,
    aiExtractedData: row.ai_extracted_data,
    version: row.version,
  };
}

function mapHistoryRow(row: HistoryRow): RequestStatusHistoryItem {
  return {
    id: row.id,
    requestId: row.request_id,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    changedBy: row.changed_by,
    changedByUser: unwrapRelation(row.actor),
    comment: row.comment,
    createdAt: row.created_at,
  };
}

function mapRpcError(message: string): never {
  if (message.includes("REQUEST_NOT_FOUND")) {
    throw new NotFoundError("Request not found");
  }
  if (message.includes("CONCURRENT_MODIFICATION")) {
    throw new ConflictError(
      "This request was modified by another action. Please refresh and try again.",
      "CONCURRENT_MODIFICATION"
    );
  }
  if (message.includes("INVALID_TRANSITION")) {
    throw new ConflictError("Invalid status transition", "INVALID_TRANSITION");
  }
  if (message.includes("FORBIDDEN_ACTION") || message.includes("FORBIDDEN_ROLE")) {
    throw new ForbiddenError("You are not authorized to perform this action");
  }
  if (message.includes("REJECTION_REASON_REQUIRED")) {
    throw new BadRequestError("Rejection reason is required", "REJECTION_REASON_REQUIRED");
  }
  throw new Error(message);
}

const REQUEST_SELECT_WITH_RELATIONS = `
  id,
  title,
  description,
  status,
  created_by,
  created_at,
  updated_at,
  submitted_at,
  reviewed_at,
  reviewed_by,
  rejection_reason,
  category,
  budget,
  currency,
  priority,
  ai_extracted_data,
  version,
  creator:profiles!requests_created_by_fkey(id, full_name, email),
  reviewer:profiles!requests_reviewed_by_fkey(id, full_name, email)
`;

export interface IRequestRepository {
  createDraft(actorId: string, input: CreateRequestInput): Promise<RequestItem>;
  findById(id: string): Promise<RequestItem | null>;
  listForActor(
    actor: Pick<UserProfile, "id" | "role">,
    query: ListRequestsQuery
  ): Promise<PaginatedResult<RequestItem>>;
  updateDraft(
    id: string,
    input: UpdateDraftRequestInput
  ): Promise<RequestItem>;
  transitionStatus(params: {
    requestId: string;
    actorId: string;
    nextStatus: RequestStatus;
    expectedVersion?: number;
    comment?: string | null;
    rejectionReason?: string | null;
  }): Promise<RequestItem>;
  getHistory(requestId: string): Promise<RequestStatusHistoryItem[]>;
}

export class SupabaseRequestRepository implements IRequestRepository {
  async createDraft(actorId: string, input: CreateRequestInput): Promise<RequestItem> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin.rpc("create_request_with_history", {
      p_actor_id: actorId,
      p_title: input.title,
      p_description: input.description,
      p_category: input.category ?? null,
      p_budget: input.budget ?? null,
      p_currency: input.currency ?? null,
      p_priority: input.priority ?? null,
      p_ai_extracted_data: input.aiExtractedData ?? null,
    });

    if (error) {
      mapRpcError(error.message);
    }

    const created = data as RequestRow;
    const hydrated = await this.findById(created.id);
    return hydrated ?? mapRequestRow(created);
  }

  async findById(id: string): Promise<RequestItem | null> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("requests")
      .select(REQUEST_SELECT_WITH_RELATIONS)
      .eq("id", id)
      .maybeSingle<RequestRow>();

    if (error) {
      throw new Error(`Failed to load request: ${error.message}`);
    }

    return data ? mapRequestRow(data) : null;
  }

  async listForActor(
    actor: Pick<UserProfile, "id" | "role">,
    query: ListRequestsQuery
  ): Promise<PaginatedResult<RequestItem>> {
    const admin = getSupabaseAdminClient();
    const { search, status, sortBy, sortOrder, page, pageSize } = query;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let listBuilder = admin
      .from("requests")
      .select(REQUEST_SELECT_WITH_RELATIONS, { count: "exact" });

    let summaryBuilder = admin.from("requests").select("status");

    if (actor.role === "CREATOR") {
      listBuilder = listBuilder.eq("created_by", actor.id);
      summaryBuilder = summaryBuilder.eq("created_by", actor.id);
    } else {
      listBuilder = listBuilder.not("submitted_at", "is", null);
      summaryBuilder = summaryBuilder.not("submitted_at", "is", null);
    }

    if (status !== "ALL") {
      listBuilder = listBuilder.eq("status", status);
    }

    if (search) {
      const sanitized = search.replace(/[%_,()]/g, " ").trim();
      if (sanitized.length > 0) {
        listBuilder = listBuilder.or(
          `title.ilike.%${sanitized}%,description.ilike.%${sanitized}%,category.ilike.%${sanitized}%`
        );
      }
    }

    listBuilder = listBuilder
      .order(sortBy, { ascending: sortOrder === "asc", nullsFirst: false })
      .range(from, to);

    const [{ data: rows, count, error: listError }, { data: statusRows, error: summaryError }] =
      await Promise.all([listBuilder, summaryBuilder]);

    if (listError) {
      throw new Error(`Failed to query requests: ${listError.message}`);
    }
    if (summaryError) {
      throw new Error(`Failed to summarize requests: ${summaryError.message}`);
    }

    const summary: RequestSummaryCounts = {
      total: 0,
      draft: 0,
      submitted: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
    };

    for (const row of (statusRows ?? []) as Array<{ status: RequestStatus }>) {
      summary.total += 1;
      if (row.status === "DRAFT") summary.draft += 1;
      else if (row.status === "SUBMITTED") summary.submitted += 1;
      else if (row.status === "APPROVED") summary.approved += 1;
      else if (row.status === "REJECTED") summary.rejected += 1;
      else if (row.status === "CANCELLED") summary.cancelled += 1;
    }

    const total = count ?? 0;
    const items = ((rows ?? []) as unknown as RequestRow[]).map(mapRequestRow);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      summary,
    };
  }

  async updateDraft(id: string, input: UpdateDraftRequestInput): Promise<RequestItem> {
    const admin = getSupabaseAdminClient();
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundError("Request not found");
    }

    if (
      input.expectedVersion !== undefined &&
      existing.version !== input.expectedVersion
    ) {
      throw new ConflictError(
        "Request was updated concurrently. Please refresh and try again.",
        "CONCURRENT_MODIFICATION"
      );
    }

    const patch: Record<string, unknown> = {
      version: existing.version + 1,
    };
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.category !== undefined) patch.category = input.category;
    if (input.budget !== undefined) patch.budget = input.budget;
    if (input.currency !== undefined) patch.currency = input.currency;
    if (input.priority !== undefined) patch.priority = input.priority;

    const { data, error } = await admin
      .from("requests")
      .update(patch)
      .eq("id", id)
      .eq("status", "DRAFT")
      .eq("version", existing.version)
      .select(REQUEST_SELECT_WITH_RELATIONS)
      .maybeSingle<RequestRow>();

    if (error) {
      throw new Error(`Failed to update request: ${error.message}`);
    }

    if (!data) {
      throw new ConflictError(
        "Draft could not be updated because its status or version changed.",
        "CONCURRENT_MODIFICATION"
      );
    }

    return mapRequestRow(data);
  }

  async transitionStatus(params: {
    requestId: string;
    actorId: string;
    nextStatus: RequestStatus;
    expectedVersion?: number;
    comment?: string | null;
    rejectionReason?: string | null;
  }): Promise<RequestItem> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin.rpc("transition_request_status", {
      p_request_id: params.requestId,
      p_actor_id: params.actorId,
      p_next_status: params.nextStatus,
      p_expected_version: params.expectedVersion ?? null,
      p_comment: params.comment ?? null,
      p_rejection_reason: params.rejectionReason ?? null,
    });

    if (error) {
      mapRpcError(error.message);
    }

    const updated = data as RequestRow;
    const hydrated = await this.findById(updated.id);
    return hydrated ?? mapRequestRow(updated);
  }

  async getHistory(requestId: string): Promise<RequestStatusHistoryItem[]> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("request_status_history")
      .select(
        `
        id,
        request_id,
        previous_status,
        new_status,
        changed_by,
        comment,
        created_at,
        actor:profiles!request_status_history_changed_by_fkey(id, full_name, email)
      `
      )
      .eq("request_id", requestId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to load status history: ${error.message}`);
    }

    return ((data ?? []) as unknown as HistoryRow[]).map(mapHistoryRow);
  }
}

export const requestRepository = new SupabaseRequestRepository();
