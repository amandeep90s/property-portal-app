CREATE TYPE "goods_listing_status" AS ENUM ('DRAFT');

CREATE TABLE "goods_listings" (
  "id" UUID NOT NULL,
  "seller_user_id" UUID NOT NULL,
  "title" VARCHAR(240) NOT NULL,
  "description" TEXT NOT NULL,
  "condition" VARCHAR(120) NOT NULL,
  "category_details" JSONB NOT NULL,
  "offer" JSONB NOT NULL,
  "country_code" CHAR(2) NOT NULL,
  "country_name" VARCHAR(120) NOT NULL,
  "state_code" VARCHAR(12) NOT NULL,
  "state_name" VARCHAR(120) NOT NULL,
  "city_name" VARCHAR(120) NOT NULL,
  "locality_id" UUID,
  "availability" VARCHAR(500),
  "status" "goods_listing_status" NOT NULL DEFAULT 'DRAFT',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  "deleted_at" TIMESTAMPTZ(6),
  CONSTRAINT "goods_listings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "goods_listings_seller_user_id_fkey"
    FOREIGN KEY ("seller_user_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "goods_listings_locality_id_fkey"
    FOREIGN KEY ("locality_id") REFERENCES "localities"("id")
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "goods_listings_category_details_object_check"
    CHECK (jsonb_typeof("category_details") = 'object'),
  CONSTRAINT "goods_listings_offer_object_check"
    CHECK (jsonb_typeof("offer") = 'object')
);

CREATE INDEX "goods_listings_seller_user_id_status_created_at_idx"
  ON "goods_listings"("seller_user_id", "status", "created_at");
