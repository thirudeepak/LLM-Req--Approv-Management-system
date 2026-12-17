import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid UUID identifier");

export const requestStatusEnum = z.enum([
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

export const requestPriorityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

const trimmedString = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must not exceed ${max} characters`);

const optionalNullableString = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must not exceed ${max} characters`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const createRequestSchema = z
  .object({
    title: trimmedString(3, 200, "Title"),
    description: trimmedString(10, 5000, "Description"),
    category: optionalNullableString(100, "Category"),
    budget: z
      .number()
      .finite("Budget must be a finite number")
      .nonnegative("Budget cannot be negative")
      .max(1_000_000_000_000, "Budget exceeds maximum allowed limit")
      .nullable()
      .optional(),
    currency: z
      .string()
      .trim()
      .min(3, "Currency code must be at least 3 characters")
      .max(10, "Currency code must not exceed 10 characters")
      .transform((val) => val.toUpperCase())
      .nullable()
      .optional(),
    priority: requestPriorityEnum.nullable().optional(),
    aiExtractedData: z.record(z.unknown()).nullable().optional(),
  })
  .strict();

export const updateDraftRequestSchema = z
  .object({
    title: trimmedString(3, 200, "Title").optional(),
    description: trimmedString(10, 5000, "Description").optional(),
    category: optionalNullableString(100, "Category"),
    budget: z
      .number()
      .finite("Budget must be a finite number")
      .nonnegative("Budget cannot be negative")
      .max(1_000_000_000_000, "Budget exceeds maximum allowed limit")
      .nullable()
      .optional(),
    currency: z
      .string()
      .trim()
      .min(3, "Currency code must be at least 3 characters")
      .max(10, "Currency code must not exceed 10 characters")
      .transform((val) => val.toUpperCase())
      .nullable()
      .optional(),
    priority: requestPriorityEnum.nullable().optional(),
    expectedVersion: z.number().int().positive().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.category !== undefined ||
      data.budget !== undefined ||
      data.currency !== undefined ||
      data.priority !== undefined,
    { message: "At least one updatable field must be provided" }
  );

export const transitionActionSchema = z
  .object({
    expectedVersion: z.number().int().positive().optional(),
    comment: optionalNullableString(1000, "Comment"),
  })
  .strict()
  .default({});

export const rejectRequestSchema = z
  .object({
    rejectionReason: trimmedString(3, 1000, "Rejection reason"),
    expectedVersion: z.number().int().positive().optional(),
    comment: optionalNullableString(1000, "Comment"),
  })
  .strict();

export const listRequestsQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  status: z
    .union([requestStatusEnum, z.literal("ALL")])
    .optional()
    .default("ALL"),
  sortBy: z
    .enum(["created_at", "updated_at", "submitted_at", "title", "status"])
    .optional()
    .default("updated_at"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateDraftRequestInput = z.infer<typeof updateDraftRequestSchema>;
export type TransitionActionInput = z.infer<typeof transitionActionSchema>;
export type RejectRequestInput = z.infer<typeof rejectRequestSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
