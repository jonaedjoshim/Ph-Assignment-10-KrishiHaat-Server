import { z } from "zod";

import { stripUndefined } from "../../lib/strip-undefined.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const userIdSchema = z.object({ id: objectId });

export const listUsersQuerySchema = z
  .object({
    role: z.enum(["user", "operator", "admin"]).optional(),
    // z.coerce.boolean() turns the string "false" into true, so parse explicitly.
    isVerified: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .transform((data) => ({
    ...stripUndefined({
      role: data.role,
      isVerified: data.isVerified,
    }),
    page: data.page,
    limit: data.limit,
  }));

export const verifyUserSchema = z.object({
  isVerified: z.boolean(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type VerifyUserInput = z.infer<typeof verifyUserSchema>;
