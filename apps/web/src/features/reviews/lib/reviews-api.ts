import type {
  CreateReviewInput,
  PublicListingReviewListResponse,
  PublicReviewListResponse,
  PublicReviewQuery,
  PublicServiceReviewListResponse,
} from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createReviewAction,
  listApprovedListingReviewsAction,
  listApprovedProfileReviewsAction,
  listApprovedServiceReviewsAction,
} from "./reviews-actions";

type PublicReview = Pick<
  PublicReviewListResponse["items"][number],
  "id" | "reviewer" | "contextType" | "serviceId" | "rating" | "review" | "createdAt"
>;

export type PublicReviewPage = Omit<PublicReviewListResponse, "items"> & {
  items: PublicReview[];
};

export const reviewsApi = {
  create: async (input: CreateReviewInput) => unwrapApiAction(await createReviewAction(input)),
  listForListing: async (listingId: string, query: PublicReviewQuery): Promise<PublicReviewPage> => {
    const page: PublicListingReviewListResponse = unwrapApiAction(
      await listApprovedListingReviewsAction(listingId, query),
    );
    return {
      ...page,
      items: page.items.map((item) => ({
        ...item,
        contextType: "LISTING" as const,
        serviceId: null,
      })),
    };
  },
  listForProfile: async (username: string, query: PublicReviewQuery): Promise<PublicReviewPage> => {
    const page = unwrapApiAction(await listApprovedProfileReviewsAction(username, query));
    return {
      ...page,
      items: page.items.map(({ id, reviewer, contextType, serviceId, rating, review, createdAt }) => ({
        id,
        reviewer,
        contextType,
        serviceId,
        rating,
        review,
        createdAt,
      })),
    };
  },
  listForService: async (serviceId: string, query: PublicReviewQuery): Promise<PublicReviewPage> => {
    const page: PublicServiceReviewListResponse = unwrapApiAction(
      await listApprovedServiceReviewsAction(serviceId, query),
    );
    return {
      ...page,
      items: page.items.map((item) => ({
        ...item,
        contextType: "SERVICE" as const,
        serviceId,
      })),
    };
  },
};
