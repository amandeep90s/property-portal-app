CREATE TYPE "duplicate_appeal_status" AS ENUM ('PENDING', 'UPHELD', 'OVERTURNED');

ALTER TABLE "listing_duplicate_candidates"
  ADD COLUMN "rejected_listing_id" UUID,
  ADD CONSTRAINT "duplicate_rejected_listing_pair_check"
    CHECK ("rejected_listing_id" IS NULL OR "rejected_listing_id" IN ("listing_id", "candidate_listing_id")),
  ADD CONSTRAINT "duplicate_rejected_listing_fkey"
    FOREIGN KEY ("rejected_listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "listing_duplicate_candidates_rejected_listing_id_idx" ON "listing_duplicate_candidates"("rejected_listing_id");

CREATE TABLE "listing_duplicate_appeals" (
  "id" UUID NOT NULL,
  "candidate_id" UUID NOT NULL,
  "listing_id" UUID NOT NULL,
  "seller_id" UUID NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "duplicate_appeal_status" NOT NULL DEFAULT 'PENDING',
  "reviewed_by" UUID,
  "review_reason" TEXT,
  "reviewed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "listing_duplicate_appeals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "duplicate_appeal_candidate_fkey" FOREIGN KEY ("candidate_id") REFERENCES "listing_duplicate_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "duplicate_appeal_listing_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "duplicate_appeal_seller_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "duplicate_appeal_reviewer_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "listing_duplicate_appeals_status_created_at_idx" ON "listing_duplicate_appeals"("status", "created_at");
CREATE INDEX "listing_duplicate_appeals_seller_id_created_at_idx" ON "listing_duplicate_appeals"("seller_id", "created_at");
CREATE UNIQUE INDEX "listing_duplicate_appeals_one_pending_idx" ON "listing_duplicate_appeals"("candidate_id") WHERE "status" = 'PENDING';
