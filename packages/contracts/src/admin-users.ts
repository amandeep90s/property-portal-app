import { z } from "zod";

export const adminUserIdSchema = z.strictObject({ id: z.uuid() });
export const adminUserQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export const adminUserStatusPatchSchema = z.strictObject({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().min(1).max(500),
});
export const adminUserResponseSchema = z.strictObject({
  id: z.uuid(),
  email: z.string().nullable(),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED"]),
  canChangeStatus: z.boolean(),
  username: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export const adminUserListResponseSchema = z.strictObject({
  items: z.array(adminUserResponseSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});
export const adminUserStatusResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

export type AdminUserId = z.infer<typeof adminUserIdSchema>;
export type AdminUserQuery = z.infer<typeof adminUserQuerySchema>;
export type AdminUserStatusPatch = z.infer<typeof adminUserStatusPatchSchema>;
export type AdminUserListResponse = z.infer<typeof adminUserListResponseSchema>;
export type AdminUserStatusResponse = z.infer<typeof adminUserStatusResponseSchema>;
