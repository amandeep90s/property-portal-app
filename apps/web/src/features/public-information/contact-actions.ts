"use server";

import { contactMessageResponseSchema, contactMessageSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { apiClient } from "@/lib/server-api-client";

export async function sendContactMessageAction(input: unknown) {
  return runApiAction(() => {
    const data = contactMessageSchema.parse(input);
    return apiClient.request("contact", contactMessageResponseSchema, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  });
}
