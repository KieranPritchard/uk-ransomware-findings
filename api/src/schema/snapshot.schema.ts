import z from "zod";

const count = z.coerce.number().int().nonnegative().default(0);

export const snapshotSchema = z.object({
  victimId: z.string().trim().min(1),
  sourceUpdatedAt: z.coerce.date(),
  employees: count,
  users: count,
  thirdparties: count,
  employeesUrl: count,
  usersUrl: count,
  lastEmployeeCompromised: z.coerce.date().nullable().default(null),
  lastUserCompromised: z.coerce.date().nullable().default(null),
  stealerStats: z.record(z.string(), z.coerce.number().nonnegative()).default({}),
});
