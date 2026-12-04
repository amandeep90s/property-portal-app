import { z } from "zod";

export const apiSuccessMetaSchema = z.object({
  requestId: z.uuid(),
});

export function apiSuccessResponseSchema<T extends z.ZodType>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    meta: apiSuccessMetaSchema,
  });
}

export type ApiSuccessResponse<T> = {
  data: T;
  meta: z.infer<typeof apiSuccessMetaSchema>;
};
