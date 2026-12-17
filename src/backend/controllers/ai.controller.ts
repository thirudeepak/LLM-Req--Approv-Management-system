import { NextRequest } from "next/server";
import {
  BadRequestError,
  errorResponse,
  successResponse,
} from "@/backend/errors/app-error";
import { requireAuth } from "@/backend/middleware/auth.middleware";
import { aiExtractionService } from "@/backend/services/ai.service";
import { aiExtractInputSchema } from "@/backend/validations/ai.schema";

export async function handleAiExtract(req: NextRequest) {
  try {
    const actor = await requireAuth();
    const raw = await req.text();
    if (!raw.trim()) {
      throw new BadRequestError("Request body is required", "EMPTY_BODY");
    }

    const parsedBody = JSON.parse(raw) as unknown;
    const { prompt } = aiExtractInputSchema.parse(parsedBody);
    const extracted = await aiExtractionService.extractRequestData(actor, prompt);

    return successResponse(
      extracted,
      "Structured request fields extracted. Review and confirm before saving."
    );
  } catch (error) {
    return errorResponse(error);
  }
}
