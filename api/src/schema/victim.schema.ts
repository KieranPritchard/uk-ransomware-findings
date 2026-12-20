import z from "zod";

export const victimSchema = z.object({
  name: z.string().trim().min(1).max(200),
  website: z.string().trim().min(1),
  sector: z.string().trim().min(1),
  groupId: z.coerce.number(),
  discoveredAt: z.coerce.date(),
  attackDate: z.coerce.date(),
  postUrl: z.string().trim().min(1),
  permalink: z.string().trim().min(1),
  pressUrl: z.string().trim().min(1),
  dataSize: z.coerce.number().nonnegative(),
  description: z.string().trim(),
});
