import type { CreateReviewInput } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";
import { createReviewAction } from "./reviews-actions";

export const reviewsApi = {
  create: async (input: CreateReviewInput) => unwrapApiAction(await createReviewAction(input)),
};
