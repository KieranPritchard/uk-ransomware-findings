import { z } from "zod";

export const nameSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
});

export const emailSchema = z.object({
    email: z.string().trim().pipe(z.email("Enter a valid email")),
    password: z.string().min(1, "Password is required"),
});