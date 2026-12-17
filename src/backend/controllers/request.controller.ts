import { NextRequest } from "next/server";
import {
  BadRequestError,
  errorResponse,
  successResponse,
} from "@/backend/errors/app-error";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { requestService } from "@/backend/services/request.service";
import {
  createRequestSchema,
  listRequestsQuerySchema,
  rejectRequestSchema,
  transitionActionSchema,
  updateDraftRequestSchema,
  uuidSchema,
} from "@/backend/validations/request.schema";

async function parseOptionalJsonBody(req: NextRequest): Promise<unknown> {
  const raw = await req.text();
  if (!raw.trim()) {
    return {};
  }
  return JSON.parse(raw) as unknown;
}

async function parseRequiredJsonBody(req: NextRequest): Promise<unknown> {
  const raw = await req.text();
  if (!raw.trim()) {
    throw new BadRequestError("Request body is required", "EMPTY_BODY");
  }
  return JSON.parse(raw) as unknown;
}

function parseUuid(id: string): string {
  return uuidSchema.parse(id);
}

export async function handleListRequests(req: NextRequest) {
  try {
    const actor = await requireAuth();
    const { searchParams } = new URL(req.url);
    const query = listRequestsQuerySchema.parse({
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });

    const result = await requestService.listRequests(actor, query);
    return successResponse(result, "Requests retrieved successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleCreateRequest(req: NextRequest) {
  try {
    const actor = await requireAuth();
    const body = await parseRequiredJsonBody(req);
    const input = createRequestSchema.parse(body);
    const created = await requestService.createDraft(actor, input);
    return successResponse(created, "Request created as Draft", 201);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleGetRequest(id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const item = await requestService.getRequestById(actor, requestId);
    return successResponse(item, "Request retrieved successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleUpdateDraft(req: NextRequest, id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const body = await parseRequiredJsonBody(req);
    const input = updateDraftRequestSchema.parse(body);
    const updated = await requestService.updateDraft(actor, requestId, input);
    return successResponse(updated, "Draft updated successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleSubmitRequest(req: NextRequest, id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const body = await parseOptionalJsonBody(req);
    const input = transitionActionSchema.parse(body);
    const updated = await requestService.submitRequest(actor, requestId, input);
    return successResponse(updated, "Request submitted successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleApproveRequest(req: NextRequest, id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const body = await parseOptionalJsonBody(req);
    const input = transitionActionSchema.parse(body);
    const updated = await requestService.approveRequest(actor, requestId, input);
    return successResponse(updated, "Request approved successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleRejectRequest(req: NextRequest, id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const body = await parseRequiredJsonBody(req);
    const input = rejectRequestSchema.parse(body);
    const updated = await requestService.rejectRequest(actor, requestId, input);
    return successResponse(updated, "Request rejected successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleCancelRequest(req: NextRequest, id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const body = await parseOptionalJsonBody(req);
    const input = transitionActionSchema.parse(body);
    const updated = await requestService.cancelRequest(actor, requestId, input);
    return successResponse(updated, "Request cancelled successfully");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleGetRequestHistory(id: string) {
  try {
    const actor = await requireAuth();
    const requestId = parseUuid(id);
    const history = await requestService.getRequestHistory(actor, requestId);
    return successResponse(history, "Request history retrieved successfully");
  } catch (error) {
    return errorResponse(error);
  }
}
