import z from "zod";

// Schema for the register request
export const registerSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name is required"),
  email: z
    .string({ error: "A valid email is required" })
    .trim()
    .toLowerCase()
    .pipe(z.email("A valid email is required")),
  password: z
    .string({ error: "Password must be between 12 and 72 bytes" })
    .min(12, "Password must be between 12 and 72 bytes")
    .refine((value) => Buffer.byteLength(value) <= 72, "Password must be between 12 and 72 bytes"),
  confirmPassword: z
    .string({ error: "Password must be between 12 and 72 bytes" })
    .min(12, "Password must be between 12 and 72 bytes")
    .refine((value) => Buffer.byteLength(value) <= 72, "Password must be between 12 and 72 bytes"),
});