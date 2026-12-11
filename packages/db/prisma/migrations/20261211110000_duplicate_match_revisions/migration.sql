ALTER TABLE "listings"
  ADD COLUMN "duplicate_match_revision" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "listing_duplicate_candidates"
  ADD COLUMN "first_match_revision" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "second_match_revision" INTEGER NOT NULL DEFAULT 0;

-- Existing draft edits cannot be reconstructed reliably from older audit rows.
UPDATE "listings" AS listing
SET "duplicate_match_revision" = 1
WHERE listing."status" = 'DRAFT'
  AND EXISTS (
    SELECT 1 FROM "listing_duplicate_candidates" AS candidate
    WHERE listing."id" IN (candidate."listing_id", candidate."candidate_listing_id")
      AND candidate."review_status" <> 'PENDING'
  );
