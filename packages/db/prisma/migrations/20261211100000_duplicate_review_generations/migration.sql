ALTER TABLE "listing_duplicate_candidates"
  ADD COLUMN "generation" INTEGER NOT NULL DEFAULT 0,
  ADD CONSTRAINT "listing_duplicate_candidates_generation_check" CHECK ("generation" >= 0);

DROP INDEX "listing_duplicate_candidates_listing_id_candidate_listing_i_key";

CREATE UNIQUE INDEX "listing_duplicate_candidates_pair_generation_key"
  ON "listing_duplicate_candidates" ("listing_id", "candidate_listing_id", "generation");

CREATE UNIQUE INDEX "listing_duplicate_candidates_one_pending_pair_idx"
  ON "listing_duplicate_candidates" ("listing_id", "candidate_listing_id")
  WHERE "review_status" = 'PENDING';
