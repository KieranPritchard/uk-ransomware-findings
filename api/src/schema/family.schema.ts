import z from "zod";

// Schema for the login request
export const familySchema = z.object({
    victimId: z.string().min(1).lowercase(),
    family: z.string().min(1),
    count: z.number(),
    sourceUpdatedAt: z.date(),
    createdAt: z.date(),
    updatedAt: z.date()
});