import { z } from "zod";

export const profileUsernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(80)
  .regex(/^[a-zA-Z0-9._-]+$/);
const languageSchema = z.enum(["EN", "HI", "PA"]);
const profileDirectoryPagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

export const publicDealerDirectoryQuerySchema = z.strictObject(profileDirectoryPagination);
export const publicDealerDirectoryItemSchema = z.strictObject({
  username: z.string(),
  avatarUrl: z.string().url().nullable(),
  fullName: z.string(),
  bio: z.string().nullable(),
  cityName: z.string(),
  stateName: z.string(),
  businessName: z.string().nullable(),
  businessType: z.string().nullable(),
  fullyVerified: z.boolean(),
});
export const publicDealerDirectoryResponseSchema = z.strictObject({
  items: z.array(publicDealerDirectoryItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export type PublicDealerDirectoryQuery = z.infer<typeof publicDealerDirectoryQuerySchema>;
export type PublicDealerDirectoryItem = z.infer<typeof publicDealerDirectoryItemSchema>;
export type PublicDealerDirectoryResponse = z.infer<typeof publicDealerDirectoryResponseSchema>;

export const createProfileSchema = z.object({
  username: profileUsernameSchema,
  fullName: z.string().trim().min(1).max(160),
  bio: z.string().trim().max(2000).nullable().optional(),
  countryCode: z.string().trim().length(2).toUpperCase(),
  countryName: z.string().trim().min(1).max(120),
  stateCode: z.string().trim().min(1).max(12),
  stateName: z.string().trim().min(1).max(120),
  cityName: z.string().trim().min(1).max(120),
  businessName: z.string().trim().max(200).nullable().optional(),
  businessType: z.string().trim().max(120).nullable().optional(),
  preferredLanguage: languageSchema.optional(),
});

export const updateProfileSchema = createProfileSchema
  .omit({ username: true })
  .partial()
  .extend({
    username: profileUsernameSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one profile field must be provided",
  });

const capabilitySchema = z.enum(["OWNER", "DEALER", "SERVICE_PROVIDER"]);

export const activateCapabilitySchema = z.object({
  capability: capabilitySchema,
});
export const removeCapabilitySchema = z.object({
  capability: capabilitySchema,
});

export const profileResponseSchema = z.object({
  username: z.string(),
  avatarUrl: z.string().url().nullable(),
  fullName: z.string(),
  bio: z.string().nullable(),
  location: z.object({
    countryCode: z.string(),
    countryName: z.string(),
    stateCode: z.string(),
    stateName: z.string(),
    cityName: z.string(),
  }),
  businessName: z.string().nullable(),
  businessType: z.string().nullable(),
  preferredLanguage: languageSchema,
  capabilities: z.array(z.enum(["OWNER", "DEALER", "SERVICE_PROVIDER"])),
  fullyVerified: z.boolean(),
});

export const capabilitiesResponseSchema = z.object({
  capabilities: z.array(z.enum(["OWNER", "DEALER", "SERVICE_PROVIDER", "ADMIN"])),
});

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CapabilityInput = z.infer<typeof activateCapabilitySchema>;
export type ProfileResponse = z.infer<typeof profileResponseSchema>;
export type CapabilitiesResponse = z.infer<typeof capabilitiesResponseSchema>;

export const MAX_AVATAR_BYTES = 1_000_000;

export const profileAvatarResponseSchema = z.strictObject({
  url: z.url().nullable(),
});
export type ProfileAvatarResponse = z.infer<typeof profileAvatarResponseSchema>;
