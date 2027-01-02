import { z } from "zod";

export const contactMessageSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .refine((value) => !/[\r\n]/.test(value)),
  email: z.string().trim().email().max(320),
  phone: z
    .string()
    .trim()
    .max(16)
    .refine((value) => value === "" || /^\+[1-9]\d{7,14}$/.test(value), "Phone must use canonical E.164 format")
    .optional(),
  message: z.string().trim().min(1).max(4000),
});

export const contactMessageResponseSchema = z.strictObject({
  sent: z.literal(true),
});

export const contactStatusSchema = z.strictObject({
  available: z.boolean(),
});

export type ContactMessage = z.infer<typeof contactMessageSchema>;
