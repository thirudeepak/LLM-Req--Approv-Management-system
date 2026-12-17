import {
  ForbiddenError,
  TooManyRequestsError,
  UnprocessableEntityError,
} from "@/backend/errors/app-error";
import {
  type AiExtractedOutput,
  aiExtractedOutputSchema,
} from "@/backend/validations/ai.schema";
import {
  defaultLlmProvider,
  type LlmExtractionProvider,
} from "@/lib/ai/extractor";
import { aiExtractionRateLimiter } from "@/lib/utils/rate-limit";
import type { UserProfile } from "@/types";

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch?.[1]?.trim() ?? trimmed;
}

function normalizeCandidateObject(rawObj: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = { ...rawObj };

  if (typeof normalized.budget === "string") {
    const cleaned = normalized.budget.replace(/[,$\s]/g, "");
    const num = Number(cleaned);
    normalized.budget = cleaned !== "" && Number.isFinite(num) ? num : null;
  }

  if (typeof normalized.priority === "string") {
    const upper = normalized.priority.trim().toUpperCase();
    normalized.priority = ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(upper)
      ? upper
      : null;
  }

  if (typeof normalized.currency === "string") {
    const upper = normalized.currency.trim().toUpperCase();
    normalized.currency = upper.length >= 3 && upper.length <= 10 ? upper : null;
  }

  return normalized;
}

export class AiExtractionService {
  constructor(
    private readonly provider: LlmExtractionProvider = defaultLlmProvider,
    private readonly enforceRateLimit = true
  ) {}

  async extractRequestData(
    actor: Pick<UserProfile, "id" | "role">,
    prompt: string
  ): Promise<AiExtractedOutput> {
    if (actor.role !== "CREATOR") {
      throw new ForbiddenError("Only Creators can use AI request extraction");
    }

    if (this.enforceRateLimit) {
      const limitResult = aiExtractionRateLimiter.check(actor.id);
      if (!limitResult.allowed) {
        throw new TooManyRequestsError(
          `AI extraction rate limit exceeded. Please wait ${limitResult.retryAfterSeconds}s.`
        );
      }
    }

    const rawOutput = await this.provider.extractRawJson(prompt);
    const jsonText = stripJsonCodeFences(rawOutput);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      throw new UnprocessableEntityError(
        "AI returned malformed JSON output. Please refine your prompt or enter fields manually.",
        "AI_MALFORMED_JSON"
      );
    }

    if (!parsedJson || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
      throw new UnprocessableEntityError(
        "AI output must be a structured JSON object.",
        "AI_INVALID_SCHEMA"
      );
    }

    const candidate = normalizeCandidateObject(parsedJson as Record<string, unknown>);
    const validated = aiExtractedOutputSchema.safeParse(candidate);

    if (!validated.success) {
      const details = validated.error.issues.map((issue) => ({
        field: issue.path.join(".") || undefined,
        message: issue.message,
      }));
      throw new UnprocessableEntityError(
        "AI extraction output failed schema validation. Please adjust your description or enter fields manually.",
        "AI_VALIDATION_FAILED",
        details
      );
    }

    return validated.data;
  }
}

export const aiExtractionService = new AiExtractionService();
