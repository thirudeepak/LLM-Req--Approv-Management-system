import { apiFetch } from "@/frontend/services/api-client";
import type {
  AiExtractedRequest,
  PaginatedResult,
  RequestItem,
  RequestPriority,
  RequestStatus,
  RequestStatusHistoryItem,
  UserProfile,
} from "@/types";

export interface ListRequestsParams {
  search?: string;
  status?: RequestStatus | "ALL";
  sortBy?: "created_at" | "updated_at" | "submitted_at" | "title" | "status";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface CreateRequestPayload {
  title: string;
  description: string;
  category?: string | null;
  budget?: number | null;
  currency?: string | null;
  priority?: RequestPriority | null;
  aiExtractedData?: Record<string, unknown> | null;
}

export interface UpdateDraftPayload {
  title?: string;
  description?: string;
  category?: string | null;
  budget?: number | null;
  currency?: string | null;
  priority?: RequestPriority | null;
  expectedVersion?: number;
}

export const authApi = {
  getMe() {
    return apiFetch<UserProfile>("/api/auth/me");
  },
  registerCreator(payload: {
    fullName: string;
    email: string;
    password: string;
  }) {
    return apiFetch<UserProfile>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  loginDemo(role: "CREATOR" | "REVIEWER" = "CREATOR") {
    return apiFetch<UserProfile>("/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({ role }),
    });
  },
};

export const requestsApi = {
  list(params: ListRequestsParams = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.status) qs.set("status", params.status);
    if (params.sortBy) qs.set("sortBy", params.sortBy);
    if (params.sortOrder) qs.set("sortOrder", params.sortOrder);
    if (params.page) qs.set("page", String(params.page));
    if (params.pageSize) qs.set("pageSize", String(params.pageSize));
    const query = qs.toString();
    return apiFetch<PaginatedResult<RequestItem>>(
      `/api/requests${query ? `?${query}` : ""}`
    );
  },

  getById(id: string) {
    return apiFetch<RequestItem>(`/api/requests/${encodeURIComponent(id)}`);
  },

  getHistory(id: string) {
    return apiFetch<RequestStatusHistoryItem[]>(
      `/api/requests/${encodeURIComponent(id)}/history`
    );
  },

  createDraft(payload: CreateRequestPayload) {
    return apiFetch<RequestItem>("/api/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateDraft(id: string, payload: UpdateDraftPayload) {
    return apiFetch<RequestItem>(`/api/requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  submit(id: string, expectedVersion?: number) {
    return apiFetch<RequestItem>(
      `/api/requests/${encodeURIComponent(id)}/submit`,
      {
        method: "PATCH",
        body: JSON.stringify(
          expectedVersion !== undefined ? { expectedVersion } : {}
        ),
      }
    );
  },

  approve(id: string, expectedVersion?: number, comment?: string) {
    return apiFetch<RequestItem>(
      `/api/requests/${encodeURIComponent(id)}/approve`,
      {
        method: "PATCH",
        body: JSON.stringify({
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
          ...(comment ? { comment } : {}),
        }),
      }
    );
  },

  reject(id: string, rejectionReason: string, expectedVersion?: number) {
    return apiFetch<RequestItem>(
      `/api/requests/${encodeURIComponent(id)}/reject`,
      {
        method: "PATCH",
        body: JSON.stringify({
          rejectionReason,
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        }),
      }
    );
  },

  cancel(id: string, expectedVersion?: number, comment?: string) {
    return apiFetch<RequestItem>(
      `/api/requests/${encodeURIComponent(id)}/cancel`,
      {
        method: "PATCH",
        body: JSON.stringify({
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
          ...(comment ? { comment } : {}),
        }),
      }
    );
  },

  extractFromPrompt(prompt: string) {
    return apiFetch<AiExtractedRequest>("/api/ai/extract", {
      method: "POST",
      body: JSON.stringify({ prompt }),
    });
  },
};
