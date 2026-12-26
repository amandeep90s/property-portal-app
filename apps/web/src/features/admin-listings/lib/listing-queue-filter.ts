import type { AdminListingQueueQuery } from "@repo/contracts";

type ListingQueueFilter = NonNullable<AdminListingQueueQuery["status"]> | "ALL";

export function parseListingQueueFilter(value: string): ListingQueueFilter {
  if (value === "ALL" || value === "PENDING_REVIEW" || value === "UNDER_REVIEW") return value;
  return "ALL";
}
