import { z } from "zod";

export const adminAuditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  action: z.string().trim().min(1).max(120).optional(),
  entityType: z.string().trim().min(1).max(120).optional(),
  actorUserId: z.string().uuid().optional(),
  entityId: z.string().uuid().optional(),
});

export const adminAuditLogItemSchema = z.object({
  id: z.string().uuid(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().uuid().nullable(),
  actor: z
    .object({
      id: z.string().uuid(),
      email: z.string().nullable(),
      fullName: z.string().nullable(),
    })
    .nullable(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
});

export const adminAuditLogListResponseSchema = z.object({
  items: z.array(adminAuditLogItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(100),
  hasMore: z.boolean(),
});

export type AdminAuditLogQuery = z.infer<typeof adminAuditLogQuerySchema>;
export type AdminAuditLogItem = z.infer<typeof adminAuditLogItemSchema>;
export type AdminAuditLogListResponse = z.infer<typeof adminAuditLogListResponseSchema>;
