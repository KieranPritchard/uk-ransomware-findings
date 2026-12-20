import z from "zod";

// Schema for the login request
export const groupSchema = z.object({
  name: z.string().min(1).lowercase()
});