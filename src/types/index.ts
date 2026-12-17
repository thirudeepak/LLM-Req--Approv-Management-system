export type UserRole = "CREATOR" | "REVIEWER";

export type RequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export type RequestPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface RequestCreatorSummary {
  id: string;
  fullName: string;
  email: string;
}

export interface RequestItem {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdBy: string;
  creator?: RequestCreatorSummary | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewer?: RequestCreatorSummary | null;
  rejectionReason: string | null;
  category: string | null;
  budget: number | null;
  currency: string | null;
  priority: RequestPriority | null;
  aiExtractedData: Record<string, unknown> | null;
  version: number;
}

export interface RequestStatusHistoryItem {
  id: string;
  requestId: string;
  previousStatus: RequestStatus | null;
  newStatus: RequestStatus;
  changedBy: string;
  changedByUser?: RequestCreatorSummary | null;
  comment: string | null;
  createdAt: string;
}

export interface AiExtractedRequest {
  title: string;
  description: string;
  category?: string | null;
  budget?: number | null;
  currency?: string | null;
  priority?: RequestPriority | null;
  additionalMetadata?: Record<string, unknown> | null;
}

export interface RequestSummaryCounts {
  total: number;
  draft: number;
  submitted: number;
  approved: number;
  rejected: number;
  cancelled: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: RequestSummaryCounts;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: {
    code: string;
    details?: ApiErrorDetail[];
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
