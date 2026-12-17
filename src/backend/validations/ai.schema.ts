import { z } from "zod";
import { requestPriorityEnum } from "./request.schema";

export const aiExtractInputSchema = z
  .object({
    prompt: z
      .string({ required_error: "Natural language input is required" })
      .trim()
      .min(10, "Please provide at least 10 characters describing your request")
      .max(2000, "Input must not exceed 2000 characters"),
  })
  .strict();

export const aiExtractedOutputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Extracted title must be at least 3 characters")
    .max(200, "Extracted title must not exceed 200 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Extracted description must be at least 10 characters")
    .max(5000, "Extracted description must not exceed 5000 characters"),
  category: z
    .string()
    .trim()
    .max(100)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .default(null),
  budget: z
    .number()
    .finite()
    .nonnegative()
    .max(1_000_000_000_000)
    .nullable()
    .optional()
    .default(null),
  currency: z
    .string()
    .trim()
    .min(3)
    .max(10)
    .transform((v) => v.toUpperCase())
    .nullable()
    .optional()
    .default(null),
  priority: requestPriorityEnum.nullable().optional().default(null),
  additionalMetadata: z.record(z.unknown()).nullable().optional().default(null),
});

export type AiExtractInput = z.infer<typeof aiExtractInputSchema>;
export type AiExtractedOutput = z.infer<typeof aiExtractedOutputSchema>;
