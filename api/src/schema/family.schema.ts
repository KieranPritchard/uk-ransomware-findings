import z from "zod";

// Schema for the login request
export const familySchema = z.object({
    snapshotId: z.string().regex(/^[a-f\d]{24}$/i, "Snapshot id is invalid"),
    victimId: z.string().min(1).lowercase(),
    family: z.string().min(1),
    count: z.number(),
    sourceUpdatedAt: z.coerce.date().optional()
});