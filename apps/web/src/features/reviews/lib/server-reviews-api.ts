import "server-only";

import { createReviewSchema, reviewCreateResponseSchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function createReview(input: unknown) {
  const parsedInput = createReviewSchema.parse(input);
  return apiClient.request("reviews", reviewCreateResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}
