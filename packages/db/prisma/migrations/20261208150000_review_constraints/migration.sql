ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_rating_range_check"
    CHECK ("rating" BETWEEN 1 AND 5),
  ADD CONSTRAINT "reviews_no_self_review_check"
    CHECK ("reviewer_user_id" <> "reviewed_user_id"),
  ADD CONSTRAINT "reviews_context_target_check"
    CHECK (
      ("context_type" = 'USER'
        AND "context_id" = "reviewed_user_id"
        AND "listing_id" IS NULL
        AND "service_id" IS NULL)
      OR
      ("context_type" = 'LISTING'
        AND ("listing_id" IS NULL OR "context_id" = "listing_id")
        AND "service_id" IS NULL)
      OR
      ("context_type" = 'SERVICE'
        AND ("service_id" IS NULL OR "context_id" = "service_id")
        AND "listing_id" IS NULL)
    );
