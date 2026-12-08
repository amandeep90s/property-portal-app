import { z } from "zod";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

export const viewingRequestTimeWindowSchema = z
  .strictObject({
    startAt: z.iso.datetime({ offset: true }),
    endAt: z.iso.datetime({ offset: true }),
  })
  .refine((window) => Date.parse(window.endAt) > Date.parse(window.startAt), {
    message: "Window end must be after its start",
    path: ["endAt"],
  });

export const viewingRequestTimeWindowsSchema = z
  .array(viewingRequestTimeWindowSchema)
  .min(1)
  .max(3);

export const viewingRequestCreateSchema = z.strictObject({
  requestedTimeWindows: viewingRequestTimeWindowsSchema,
});

export const viewingRequestIdSchema = z.strictObject({
  id: z.uuid(),
});

export const viewingRequestStatusSchema = z.enum([
  "REQUESTED",
  "CONFIRMED",
  "DECLINED",
  "CANCELLED",
  "COMPLETED",
]);

export const viewingRequestListQuerySchema = z.strictObject({
  ...pagination,
  status: viewingRequestStatusSchema.optional(),
});

const viewingRequestItemSchema = z.strictObject({
  id: z.uuid(),
  listing: z.strictObject({
    id: z.uuid(),
    slug: z.string(),
    title: z.string(),
  }),
  requestedTimeWindows: viewingRequestTimeWindowsSchema,
  status: viewingRequestStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const viewingRequestResponseSchema = viewingRequestItemSchema;

export const viewingRequestListResponseSchema = z.strictObject({
  items: z.array(viewingRequestItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const viewingRequestStatusInputSchema = z.strictObject({
  status: z.enum(["CONFIRMED", "DECLINED"]),
});

export const viewingRequestStatusResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["CONFIRMED", "DECLINED"]),
  updatedAt: z.iso.datetime(),
});

export const viewingRequestCustomerStatusInputSchema = z.strictObject({
  status: z.enum(["CANCELLED", "COMPLETED"]),
});

export const viewingRequestCustomerStatusResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["CANCELLED", "COMPLETED"]),
  updatedAt: z.iso.datetime(),
});

export type ViewingRequestCreateInput = z.infer<
  typeof viewingRequestCreateSchema
>;
export type ViewingRequestListQuery = z.infer<
  typeof viewingRequestListQuerySchema
>;
export type ViewingRequestResponse = z.infer<
  typeof viewingRequestResponseSchema
>;
export type ViewingRequestListResponse = z.infer<
  typeof viewingRequestListResponseSchema
>;
export type ViewingRequestStatusInput = z.infer<
  typeof viewingRequestStatusInputSchema
>;
export type ViewingRequestStatusResponse = z.infer<
  typeof viewingRequestStatusResponseSchema
>;
export type ViewingRequestCustomerStatusInput = z.infer<
  typeof viewingRequestCustomerStatusInputSchema
>;
export type ViewingRequestCustomerStatusResponse = z.infer<
  typeof viewingRequestCustomerStatusResponseSchema
>;
