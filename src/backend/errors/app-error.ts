import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse } from "@/types";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Invalid request payload", code = "VALIDATION_ERROR", details?: ApiErrorDetail[]) {
    super(message, 400, code, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", code = "UNAUTHORIZED") {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action", code = "FORBIDDEN") {
    super(message, 403, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", code = "NOT_FOUND") {
    super(message, 404, code);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Invalid state transition or concurrent modification", code = "CONFLICT") {
    super(message, 409, code);
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message = "Unable to process payload", code = "UNPROCESSABLE_ENTITY", details?: ApiErrorDetail[]) {
    super(message, 422, code, details);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests. Please try again shortly.", code = "RATE_LIMITED") {
    super(message, 429, code);
  }
}

export class InternalServerError extends AppError {
  constructor(message = "An unexpected internal error occurred", code = "INTERNAL_ERROR") {
    super(message, 500, code);
  }
}

export function successResponse<T>(
  data: T,
  message = "Success",
  status = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    { status }
  );
}

export function errorResponse(error: unknown): NextResponse<ApiErrorResponse> {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        message: error.message,
        error: {
          code: error.code,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const details: ApiErrorDetail[] = error.issues.map((issue) => ({
      field: issue.path.join(".") || undefined,
      message: issue.message,
    }));
    return NextResponse.json(
      {
        success: false,
        message: details[0]?.message ?? "Validation failed",
        error: {
          code: "VALIDATION_ERROR",
          details,
        },
      },
      { status: 400 }
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      {
        success: false,
        message: "Malformed JSON request body",
        error: {
          code: "MALFORMED_JSON",
        },
      },
      { status: 400 }
    );
  }

  console.error("[API_INTERNAL_ERROR]", error);
  return NextResponse.json(
    {
      success: false,
      message: "An unexpected internal error occurred",
      error: {
        code: "INTERNAL_ERROR",
      },
    },
    { status: 500 }
  );
}
