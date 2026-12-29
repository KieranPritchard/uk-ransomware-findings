import z from "zod";

export const updateNameSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
});

export const changeEmailSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email("A valid email is required")),
    password: z.string().min(1, "Password is required"),
});