"use server";

import { createReviewSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { createReview } from "./server-reviews-api";

export async function createReviewAction(input: unknown) {
  return runApiAction(() => createReview(createReviewSchema.parse(input)));
}
