import { z } from "zod";

import { USER_INPUT_CONSTRAINTS } from "@/types";

/**
 * Zod schema for validating GeneratePlanCommand request body.
 *
 * Validates:
 * - user_input is a string
 * - user_input has minimum length of 20 characters (after trim)
 * - user_input has maximum length of 5000 characters
 * - user_input is not empty or only whitespace
 */
export const GeneratePlanCommandSchema = z.object({
  user_input: z
    .string()
    .min(USER_INPUT_CONSTRAINTS.MIN_LENGTH, {
      message: `user_input must be at least ${USER_INPUT_CONSTRAINTS.MIN_LENGTH} characters`,
    })
    .max(USER_INPUT_CONSTRAINTS.MAX_LENGTH, {
      message: `user_input must not exceed ${USER_INPUT_CONSTRAINTS.MAX_LENGTH} characters`,
    })
    .refine((val) => val.trim().length >= USER_INPUT_CONSTRAINTS.MIN_LENGTH, {
      message: "user_input cannot be empty or only whitespace",
    }),
});

/**
 * Type inferred from GeneratePlanCommandSchema.
 * Matches GeneratePlanCommand from src/types.ts
 */
export type GeneratePlanCommand = z.infer<typeof GeneratePlanCommandSchema>;
