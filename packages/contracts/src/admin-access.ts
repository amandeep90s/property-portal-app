import { z } from "zod";

export const adminPermissionSchema = z.enum([
  "USER_SUPPORT",
  "LISTING_MODERATION",
  "SELLER_VERIFICATION",
  "PRIVACY_REVIEW",
  "BILLING",
  "CONFIGURATION",
  "AUDIT_READ",
]);

export const adminAccessResponseSchema = z.object({
  grants: z.array(
    z.discriminatedUnion("scopeType", [
      z.object({
        permission: adminPermissionSchema,
        scopeType: z.literal("GLOBAL"),
        expiresAt: z.iso.datetime().nullable(),
      }),
      z.object({
        permission: adminPermissionSchema,
        scopeType: z.literal("CITY"),
        countryCode: z.string(),
        stateCode: z.string(),
        cityName: z.string(),
        expiresAt: z.iso.datetime().nullable(),
      }),
    ]),
  ),
});

export type AdminAccessResponse = z.infer<typeof adminAccessResponseSchema>;
