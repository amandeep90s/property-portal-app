import type { DuplicateComparisonListing } from "@repo/contracts";

type Listing = Pick<DuplicateComparisonListing, "id" | "status" | "isDeleted">;

export function eligibleDuplicateListings<T extends Listing>(listings: T[], action: "START_REVIEW" | "DUPLICATE"): T[] {
  if (listings.some((listing) => listing.isDeleted)) return [];
  return listings.filter((listing) =>
    action === "START_REVIEW"
      ? listing.status === "PUBLISHED"
      : listing.status === "PENDING_REVIEW" || listing.status === "UNDER_REVIEW",
  );
}
