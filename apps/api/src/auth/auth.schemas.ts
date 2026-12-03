import { z } from "zod";

const emailSchema = z.string().trim().email().max(320);
const passwordSchema = z.string().min(12).max(128);
const opaqueTokenSchema = z.string().min(32).max(128);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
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
