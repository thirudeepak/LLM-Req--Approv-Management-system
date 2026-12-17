import type { ApiErrorDetail, ApiResponse } from "@/types";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(
    message: string,
    status: number,
    code: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(
  input: string,
  init?: RequestInit
): Promise<{ data: T; message: string }> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "same-origin",
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      "Unexpected response format from server",
      response.status,
      "INVALID_RESPONSE"
    );
  }

  if (!response.ok || !payload.success) {
    const errPayload = payload && !payload.success ? payload : null;
    throw new ApiClientError(
      errPayload?.message ?? "Request failed",
      response.status,
      errPayload?.error?.code ?? "REQUEST_FAILED",
      errPayload?.error?.details
    );
  }

  return { data: payload.data, message: payload.message };
}
