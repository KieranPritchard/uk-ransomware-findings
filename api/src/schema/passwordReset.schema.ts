import { z } from "zod";

// Validates the forgot password request
export const forgotPasswordSchema = z.object({
    email: z.string().trim().email("Enter a valid email address"),
});

// Validates the shape of the reset request (the service checks the password rules)
export const resetPasswordSchema = z.object({
    token: z.string().min(1),
    password: z.string(),
    confirmPassword: z.string(),
});