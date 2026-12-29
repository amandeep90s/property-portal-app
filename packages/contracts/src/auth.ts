import { z } from "zod";

const emailSchema = z.string().trim().email().max(320);
const passwordSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^(?=[\s\S]*[a-z])(?=[\s\S]*[A-Z])(?=[\s\S]*[0-9])(?=[\s\S]*[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])/);
const opaqueTokenSchema = z.string().min(32).max(128);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const loginWithCodeSchema = loginSchema.extend({
  code: z.string().regex(/^\d{6}$/),
});

export const adminLoginSchema = loginWithCodeSchema;

export const adminRefreshSchema = z.object({
  activity: z.boolean(),
});

export const emailSchemaBody = z.object({
  email: emailSchema,
});

export const tokenSchema = z.object({
  token: opaqueTokenSchema,
});

export const resetPasswordSchema = z.object({
  token: opaqueTokenSchema,
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

export const sessionResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().nullable(),
    roles: z.array(z.enum(["OWNER", "DEALER", "SERVICE_PROVIDER", "ADMIN"])),
    profile: z
      .object({
        username: z.string(),
        fullName: z.string(),
        preferredLanguage: z.enum(["EN", "HI", "PA"]),
      })
      .nullable(),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type LoginWithCodeInput = z.infer<typeof loginWithCodeSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AdminRefreshInput = z.infer<typeof adminRefreshSchema>;
export type EmailInput = z.infer<typeof emailSchemaBody>;
export type TokenInput = z.infer<typeof tokenSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type MessageResponse = z.infer<typeof messageResponseSchema>;
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
