import { z } from "zod";

export const registerCreatorSchema = z
  .object({
    fullName: z
      .string({ required_error: "Full name is required" })
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(120, "Full name must not exceed 120 characters"),
    email: z
      .string({ required_error: "Work email is required" })
      .trim()
      .email("Please enter a valid email address")
      .max(255, "Email must not exceed 255 characters")
      .transform((v) => v.toLowerCase()),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must not exceed 128 characters"),
  })
  .strict();

export const demoLoginSchema = z
  .object({
    role: z.enum(["CREATOR", "REVIEWER"]).optional().default("CREATOR"),
  })
  .strict()
  .default({});

export type RegisterCreatorInput = z.infer<typeof registerCreatorSchema>;
export type DemoLoginInput = z.infer<typeof demoLoginSchema>;
