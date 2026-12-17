import { AppError } from "@/backend/errors/app-error";

export type LlmProviderName = "openai" | "gemini";

export interface LlmExtractionProvider {
  extractRawJson(prompt: string): Promise<string>;
}

const SYSTEM_INSTRUCTION = `You are a structured request extraction assistant for an enterprise Request Management & Approval System (RequestFlow).
Extract structured request fields from the user's natural-language description.
Return ONLY a valid JSON object matching these fields:
- title: concise professional title (3 to 200 characters)
- description: clear, complete business description of the request (10 to 5000 characters)
- category: short category label such as "IT Equipment", "Software License", "Travel", "Facilities", "Marketing", "Operations", or null if unclear
- budget: numeric budget amount (number without currency symbols/commas) or null if not mentioned
- currency: 3-letter ISO currency code in uppercase (e.g., "INR", "USD", "EUR", "GBP") or null if not mentioned (map "rupees"/"Rs" -> "INR", "dollars" -> "USD", "euros" -> "EUR")
- priority: one of "LOW", "MEDIUM", "HIGH", "URGENT", or null if not indicated

Never include workflow decisions, approval statuses, or user roles. Only extract factual request attributes.`;

function getProviderConfig(): {
  provider: LlmProviderName;
  apiKey: string;
  model: string;
  timeoutMs: number;
} {
  const rawProvider = (process.env.LLM_PROVIDER || "openai").toLowerCase().trim();
  const provider: LlmProviderName = rawProvider === "gemini" ? "gemini" : "openai";
  const apiKey = (process.env.LLM_API_KEY || "").trim();

  if (!apiKey) {
    throw new AppError(
      "AI extraction is not configured on the server (missing LLM_API_KEY).",
      502,
      "AI_NOT_CONFIGURED"
    );
  }

  const defaultModel =
    provider === "gemini" ? "gemini-3.5-flash-lite" : "gpt-4o-mini";
  const model = (process.env.LLM_MODEL || defaultModel).trim();
  const parsedTimeout = Number(process.env.LLM_TIMEOUT_MS || "15000");
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 1000 && parsedTimeout <= 60000
      ? parsedTimeout
      : 15000;

  return { provider, apiKey, model, timeoutMs };
}

async function mapUpstreamError(response: Response): Promise<AppError> {
  let errorCode = "";
  let errorType = "";
  let errorMsg = "";

  try {
    const body = (await response.json()) as {
      error?: { code?: string; type?: string; message?: string; status?: string };
    };
    errorCode = String(body.error?.code ?? body.error?.status ?? "").toLowerCase();
    errorType = String(body.error?.type ?? "").toLowerCase();
    errorMsg = String(body.error?.message ?? "").toLowerCase();
  } catch {
    // Ignore non-JSON upstream error bodies
  }

  if (response.status === 429) {
    if (
      errorCode.includes("quota") ||
      errorCode.includes("credit") ||
      errorType.includes("quota") ||
      errorMsg.includes("quota") ||
      errorMsg.includes("credit")
    ) {
      return new AppError(
        "AI provider quota or credits exhausted (HTTP 429). Add credits to your OpenAI account or switch LLM_PROVIDER=gemini in .env.local.",
        429,
        "AI_QUOTA_EXCEEDED"
      );
    }
    return new AppError(
      "AI provider rate limit reached (HTTP 429). Please wait a moment and try again.",
      429,
      "AI_RATE_LIMITED"
    );
  }

  if (response.status === 401 || response.status === 403) {
    return new AppError(
      `AI provider rejected the configured LLM_API_KEY (HTTP ${response.status}).`,
      502,
      "AI_AUTH_ERROR"
    );
  }

  return new AppError(
    `AI provider returned an error (HTTP ${response.status}).`,
    502,
    "AI_PROVIDER_ERROR"
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AppError(
        "AI extraction timed out. Please try again or fill in the form manually.",
        504,
        "AI_TIMEOUT"
      );
    }
    throw new AppError(
      "Unable to reach the configured AI provider.",
      502,
      "AI_PROVIDER_UNREACHABLE"
    );
  } finally {
    clearTimeout(timer);
  }
}

export class EnvLlmExtractionProvider implements LlmExtractionProvider {
  async extractRawJson(prompt: string): Promise<string> {
    const { provider, apiKey, model, timeoutMs } = getProviderConfig();

    if (provider === "gemini") {
      return this.callGemini(prompt, apiKey, model, timeoutMs);
    }
    return this.callOpenAi(prompt, apiKey, model, timeoutMs);
  }

  private async callOpenAi(
    prompt: string,
    apiKey: string,
    model: string,
    timeoutMs: number
  ): Promise<string> {
    const response = await fetchWithTimeout(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          messages: [
            { role: "system", content: SYSTEM_INSTRUCTION },
            { role: "user", content: prompt },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "request_extraction",
              strict: true,
              schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  category: { type: ["string", "null"] },
                  budget: { type: ["number", "null"] },
                  currency: { type: ["string", "null"] },
                  priority: {
                    type: ["string", "null"],
                    enum: ["LOW", "MEDIUM", "HIGH", "URGENT", null],
                  },
                },
                required: [
                  "title",
                  "description",
                  "category",
                  "budget",
                  "currency",
                  "priority",
                ],
              },
            },
          },
        }),
      },
      timeoutMs
    );

    if (!response.ok) {
      throw await mapUpstreamError(response);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      throw new AppError("AI provider returned an empty response.", 502, "AI_EMPTY_RESPONSE");
    }
    return content;
  }

  private async callGemini(
    prompt: string,
    apiKey: string,
    model: string,
    timeoutMs: number
  ): Promise<string> {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const response = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                description: { type: "STRING" },
                category: { type: "STRING", nullable: true },
                budget: { type: "NUMBER", nullable: true },
                currency: { type: "STRING", nullable: true },
                priority: {
                  type: "STRING",
                  enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
                  nullable: true,
                },
              },
              required: ["title", "description"],
            },
          },
        }),
      },
      timeoutMs
    );

    if (!response.ok) {
      throw await mapUpstreamError(response);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new AppError("AI provider returned an empty response.", 502, "AI_EMPTY_RESPONSE");
    }
    return text;
  }
}

export const defaultLlmProvider = new EnvLlmExtractionProvider();
