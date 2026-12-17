import { describe, expect, it } from "vitest";
import {
  AppError,
  ForbiddenError,
  UnprocessableEntityError,
} from "@/backend/errors/app-error";
import { AiExtractionService } from "@/backend/services/ai.service";
import type { LlmExtractionProvider } from "@/lib/ai/extractor";

const CREATOR = { id: "creator-1", role: "CREATOR" as const };
const REVIEWER = { id: "reviewer-1", role: "REVIEWER" as const };

describe("AiExtractionService Validation & Error Handling", () => {
  it("13a. parses and validates valid structured JSON from LLM output", async () => {
    const mockProvider: LlmExtractionProvider = {
      async extractRawJson() {
        return JSON.stringify({
          title: "Development Laptop",
          description: "Laptop required for development and application testing",
          category: "IT Equipment",
          budget: 80000,
          currency: "inr",
          priority: "medium",
        });
      },
    };

    const service = new AiExtractionService(mockProvider, false);
    const extracted = await service.extractRequestData(
      CREATOR,
      "I need a laptop for our development team with a budget of 80000 rupees."
    );

    expect(extracted).toEqual({
      title: "Development Laptop",
      description: "Laptop required for development and application testing",
      category: "IT Equipment",
      budget: 80000,
      currency: "INR",
      priority: "MEDIUM",
      additionalMetadata: null,
    });
  });

  it("13b. rejects malformed JSON output cleanly with UnprocessableEntityError", async () => {
    const mockProvider: LlmExtractionProvider = {
      async extractRawJson() {
        return "{ not valid json ::: ";
      },
    };

    const service = new AiExtractionService(mockProvider, false);
    await expect(
      service.extractRequestData(CREATOR, "Need a laptop for development team")
    ).rejects.toThrow(UnprocessableEntityError);
  });

  it("13c. rejects LLM output missing required fields or violating constraints", async () => {
    const mockProvider: LlmExtractionProvider = {
      async extractRawJson() {
        return JSON.stringify({
          title: "PC",
          description: "Short",
          budget: -500,
        });
      },
    };

    const service = new AiExtractionService(mockProvider, false);
    await expect(
      service.extractRequestData(CREATOR, "Need a laptop for development team")
    ).rejects.toThrow(UnprocessableEntityError);
  });

  it("propagates provider timeout / upstream errors safely", async () => {
    const mockProvider: LlmExtractionProvider = {
      async extractRawJson() {
        throw new AppError("AI extraction timed out.", 504, "AI_TIMEOUT");
      },
    };

    const service = new AiExtractionService(mockProvider, false);
    await expect(
      service.extractRequestData(CREATOR, "Need a laptop for development team")
    ).rejects.toMatchObject({ statusCode: 504, code: "AI_TIMEOUT" });
  });

  it("blocks Reviewers from calling AI extraction", async () => {
    const mockProvider: LlmExtractionProvider = {
      async extractRawJson() {
        return "{}";
      },
    };

    const service = new AiExtractionService(mockProvider, false);
    await expect(
      service.extractRequestData(REVIEWER, "Need a laptop for development team")
    ).rejects.toThrow(ForbiddenError);
  });
});
