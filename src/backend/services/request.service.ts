import { ConflictError, NotFoundError } from "@/backend/errors/app-error";
import {
  type IRequestRepository,
  requestRepository,
} from "@/backend/repositories/request.repository";
import type {
  CreateRequestInput,
  ListRequestsQuery,
  RejectRequestInput,
  TransitionActionInput,
  UpdateDraftRequestInput,
} from "@/backend/validations/request.schema";
import {
  assertCanTransition,
  assertRequestActionAuthorized,
} from "@/backend/workflows/request-workflow";
import type {
  PaginatedResult,
  RequestItem,
  RequestStatusHistoryItem,
  UserProfile,
} from "@/types";

export class RequestService {
  constructor(private readonly repository: IRequestRepository = requestRepository) {}

  async createDraft(
    actor: UserProfile,
    input: CreateRequestInput
  ): Promise<RequestItem> {
    assertRequestActionAuthorized(actor, null, "CREATE");
    return this.repository.createDraft(actor.id, input);
  }

  async listRequests(
    actor: UserProfile,
    query: ListRequestsQuery
  ): Promise<PaginatedResult<RequestItem>> {
    return this.repository.listForActor(actor, query);
  }

  async getRequestById(actor: UserProfile, requestId: string): Promise<RequestItem> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "VIEW");
    return request;
  }

  async getRequestHistory(
    actor: UserProfile,
    requestId: string
  ): Promise<RequestStatusHistoryItem[]> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "VIEW_HISTORY");
    return this.repository.getHistory(requestId);
  }

  async updateDraft(
    actor: UserProfile,
    requestId: string,
    input: UpdateDraftRequestInput
  ): Promise<RequestItem> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "EDIT_DRAFT");

    if (request.status !== "DRAFT") {
      throw new ConflictError(
        "Only Draft requests can be edited",
        "INVALID_STATE_FOR_EDIT"
      );
    }

    return this.repository.updateDraft(requestId, input);
  }

  async submitRequest(
    actor: UserProfile,
    requestId: string,
    input: TransitionActionInput = {}
  ): Promise<RequestItem> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "SUBMIT");
    assertCanTransition(request.status, "SUBMITTED");

    return this.repository.transitionStatus({
      requestId,
      actorId: actor.id,
      nextStatus: "SUBMITTED",
      expectedVersion: input.expectedVersion,
      comment: input.comment ?? null,
    });
  }

  async approveRequest(
    actor: UserProfile,
    requestId: string,
    input: TransitionActionInput = {}
  ): Promise<RequestItem> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "APPROVE");
    assertCanTransition(request.status, "APPROVED");

    return this.repository.transitionStatus({
      requestId,
      actorId: actor.id,
      nextStatus: "APPROVED",
      expectedVersion: input.expectedVersion,
      comment: input.comment ?? null,
    });
  }

  async rejectRequest(
    actor: UserProfile,
    requestId: string,
    input: RejectRequestInput
  ): Promise<RequestItem> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "REJECT");
    assertCanTransition(request.status, "REJECTED");

    return this.repository.transitionStatus({
      requestId,
      actorId: actor.id,
      nextStatus: "REJECTED",
      expectedVersion: input.expectedVersion,
      comment: input.comment ?? input.rejectionReason,
      rejectionReason: input.rejectionReason,
    });
  }

  async cancelRequest(
    actor: UserProfile,
    requestId: string,
    input: TransitionActionInput = {}
  ): Promise<RequestItem> {
    const request = await this.repository.findById(requestId);
    if (!request) {
      throw new NotFoundError("Request not found");
    }

    assertRequestActionAuthorized(actor, request, "CANCEL");
    assertCanTransition(request.status, "CANCELLED");

    return this.repository.transitionStatus({
      requestId,
      actorId: actor.id,
      nextStatus: "CANCELLED",
      expectedVersion: input.expectedVersion,
      comment: input.comment ?? null,
    });
  }
}

export const requestService = new RequestService();
