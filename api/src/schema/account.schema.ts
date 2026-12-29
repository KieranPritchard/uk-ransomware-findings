import z from "zod";

// Schema for changing the user's name
export const updateNameSchema = z.object({
    name: z.string({ error: "Name is required" }).trim().min(1, "Name is required"),
});

// Schema for requesting an email change
export const changeEmailSchema = z.object({
    email: z
        .string({ error: "A valid email is required" })
        .trim()
        .toLowerCase()
        .pipe(z.email("A valid email is required")),
    password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});