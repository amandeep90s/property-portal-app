import { z } from "zod";

const publicUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    if (value.startsWith("/")) return !value.startsWith("//");
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Use a local path or an HTTP(S) URL");

const campaignFields = z.strictObject({
  advertiser: z.string().trim().min(1).max(160),
  titleEn: z.string().trim().min(1).max(120),
  titlePa: z.string().trim().min(1).max(120),
  titleHi: z.string().trim().min(1).max(120),
  href: publicUrl,
  openInNewTab: z.boolean(),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  sortOrder: z.number().int().min(0).max(10000),
});

export const tickerCampaignStatusSchema = z.enum(["DRAFT", "SCHEDULED", "PAUSED", "CANCELLED", "COMPLETED"]);
export const tickerCampaignDisplayStatusSchema = z.enum([
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "PAUSED",
  "CANCELLED",
  "COMPLETED",
]);
export const adminTickerCampaignCreateSchema = campaignFields.refine(
  (value) => Date.parse(value.endsAt) > Date.parse(value.startsAt),
  { path: ["endsAt"], message: "End date must be after start date" },
);
export const adminTickerCampaignPatchSchema = campaignFields
  .partial()
  .extend({ status: tickerCampaignStatusSchema.optional() })
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");
export const tickerCampaignIdSchema = z.strictObject({ id: z.uuid() });
export const tickerCampaignDeletedResponseSchema = z.strictObject({ id: z.uuid() });
export const adminTickerCampaignQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminTickerCampaignResponseSchema = campaignFields.extend({
  id: z.uuid(),
  status: tickerCampaignStatusSchema,
  displayStatus: tickerCampaignDisplayStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const adminTickerCampaignListResponseSchema = z.object({
  items: z.array(adminTickerCampaignResponseSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});
export const publicTickerCampaignResponseSchema = z.strictObject({
  id: z.uuid(),
  titleEn: z.string(),
  titlePa: z.string(),
  titleHi: z.string(),
  href: publicUrl,
  openInNewTab: z.boolean(),
});
export const publicTickerCampaignListResponseSchema = z.array(publicTickerCampaignResponseSchema);

export type AdminTickerCampaignCreate = z.infer<typeof adminTickerCampaignCreateSchema>;
export type AdminTickerCampaignPatch = z.infer<typeof adminTickerCampaignPatchSchema>;
export type AdminTickerCampaignQuery = z.infer<typeof adminTickerCampaignQuerySchema>;
export type TickerCampaignId = z.infer<typeof tickerCampaignIdSchema>;
export type AdminTickerCampaignResponse = z.infer<typeof adminTickerCampaignResponseSchema>;
export type PublicTickerCampaignResponse = z.infer<typeof publicTickerCampaignResponseSchema>;
