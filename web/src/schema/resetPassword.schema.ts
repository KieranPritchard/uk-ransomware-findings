import { z } from "zod";

// Validates the new password, matching the api rules
export const resetPasswordSchema = z.object({
    password: z
        .string()
        .min(15, "Use at least 15 characters")
        .refine((value) => new TextEncoder().encode(value).length <= 72, "Password is too long"),
    confirmPassword: z.string().min(1, "Confirm your password"),
});