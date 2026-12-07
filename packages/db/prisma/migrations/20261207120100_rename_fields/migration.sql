-- RenameForeignKey
ALTER TABLE "listing_duplicate_appeals" RENAME CONSTRAINT "duplicate_appeal_candidate_fkey" TO "listing_duplicate_appeals_candidate_id_fkey";

-- RenameForeignKey
ALTER TABLE "listing_duplicate_appeals" RENAME CONSTRAINT "duplicate_appeal_listing_fkey" TO "listing_duplicate_appeals_listing_id_fkey";

-- RenameForeignKey
ALTER TABLE "listing_duplicate_appeals" RENAME CONSTRAINT "duplicate_appeal_reviewer_fkey" TO "listing_duplicate_appeals_reviewed_by_fkey";

-- RenameForeignKey
ALTER TABLE "listing_duplicate_appeals" RENAME CONSTRAINT "duplicate_appeal_seller_fkey" TO "listing_duplicate_appeals_seller_id_fkey";

-- RenameForeignKey
ALTER TABLE "listing_duplicate_candidates" RENAME CONSTRAINT "duplicate_rejected_listing_fkey" TO "listing_duplicate_candidates_rejected_listing_id_fkey";
