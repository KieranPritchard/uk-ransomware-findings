import { z } from "zod";

// Validates the email used to request a reset link
export const forgotPasswordSchema = z.object({
    email: z.string().trim().email("Enter a valid email address"),
});