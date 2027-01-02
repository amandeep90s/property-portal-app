-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'DELETED');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('OWNER', 'DEALER', 'SERVICE_PROVIDER', 'ADMIN');

-- CreateEnum
CREATE TYPE "goods_listing_status" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'PUBLISHED', 'REJECTED', 'PAUSED', 'SOLD', 'RENTED', 'EXPIRED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "preferred_language" AS ENUM ('EN', 'HI', 'PA');

-- CreateEnum
CREATE TYPE "admin_permission" AS ENUM ('USER_SUPPORT', 'LISTING_MODERATION', 'SELLER_VERIFICATION', 'PRIVACY_REVIEW', 'BILLING', 'CONFIGURATION', 'AUDIT_READ');

-- CreateEnum
CREATE TYPE "admin_scope_type" AS ENUM ('GLOBAL', 'CITY');

-- CreateEnum
CREATE TYPE "verification_type" AS ENUM ('IDENTITY', 'DEALER_BUSINESS', 'RERA_AGENT_REGISTRATION');

-- CreateEnum
CREATE TYPE "verification_status" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "verification_document_type" AS ENUM ('PAN', 'VOTER_ID', 'DRIVING_LICENCE', 'PASSPORT', 'BUSINESS_REGISTRATION', 'RERA_CERTIFICATE', 'PROPERTY_TAX_RECORD', 'UTILITY_BILL', 'SALE_DEED_EXCERPT', 'ALLOTMENT_LETTER', 'OWNER_AUTHORIZATION', 'OTHER');

-- CreateEnum
CREATE TYPE "listing_authority_type" AS ENUM ('OWNER', 'AUTHORIZED_REPRESENTATIVE', 'AUTHORIZED_DEALER');

-- CreateEnum
CREATE TYPE "listing_authorization_status" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REVOKED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "property_purpose" AS ENUM ('SALE', 'RENT', 'LEASE', 'PG');

-- CreateEnum
CREATE TYPE "area_unit" AS ENUM ('SQFT', 'SQYD', 'SQM', 'MARLA', 'KANAL', 'ACRE');

-- CreateEnum
CREATE TYPE "area_basis" AS ENUM ('CARPET', 'BUILT_UP', 'SUPER_BUILT_UP', 'PLOT', 'UNSPECIFIED');

-- CreateEnum
CREATE TYPE "price_type" AS ENUM ('TOTAL', 'MONTHLY', 'YEARLY', 'PER_UNIT', 'PER_BED_MONTH', 'PER_ROOM_MONTH');

-- CreateEnum
CREATE TYPE "furnishing" AS ENUM ('UNFURNISHED', 'SEMI_FURNISHED', 'FURNISHED', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "listing_status" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'PUBLISHED', 'REJECTED', 'PAUSED', 'SOLD', 'RENTED', 'LEASED', 'EXPIRED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "brokerage_disclosure" AS ENUM ('NONE', 'AMOUNT', 'NEGOTIABLE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "pg_price_basis" AS ENUM ('PER_BED', 'PER_ROOM', 'WHOLE_PROPERTY');

-- CreateEnum
CREATE TYPE "pg_meals" AS ENUM ('INCLUDED', 'OPTIONAL', 'NOT_PROVIDED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "facing_direction" AS ENUM ('NORTH', 'NORTH_EAST', 'EAST', 'SOUTH_EAST', 'SOUTH', 'SOUTH_WEST', 'WEST', 'NORTH_WEST', 'OTHER', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "possession_status" AS ENUM ('READY_TO_MOVE', 'UNDER_CONSTRUCTION', 'NEW_LAUNCH', 'RESALE', 'OTHER', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "duplicate_review_status" AS ENUM ('PENDING', 'DUPLICATE', 'NOT_DUPLICATE', 'AUTHORIZED_CO_LISTING');

-- CreateEnum
CREATE TYPE "duplicate_appeal_status" AS ENUM ('PENDING', 'UPHELD', 'OVERTURNED');

-- CreateEnum
CREATE TYPE "enquiry_response_status" AS ENUM ('NEW', 'CONTACTED', 'VIEWING_ARRANGED', 'CLOSED', 'SPAM');

-- CreateEnum
CREATE TYPE "alert_frequency" AS ENUM ('OFF', 'DAILY', 'WEEKLY');

-- CreateEnum
CREATE TYPE "viewing_request_status" AS ENUM ('REQUESTED', 'CONFIRMED', 'DECLINED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "privacy_request_type" AS ENUM ('ACCESS', 'CORRECTION', 'DELETION', 'CONSENT_WITHDRAWAL', 'GRIEVANCE');

-- CreateEnum
CREATE TYPE "privacy_request_status" AS ENUM ('OPEN', 'IN_REVIEW', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "review_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "review_context_type" AS ENUM ('USER', 'LISTING', 'SERVICE');

-- CreateEnum
CREATE TYPE "service_price_type" AS ENUM ('FIXED', 'STARTING_AT', 'QUOTE', 'HOURLY', 'DAILY');

-- CreateEnum
CREATE TYPE "service_status" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "report_target_type" AS ENUM ('USER', 'LISTING', 'REVIEW', 'SERVICE');

-- CreateEnum
CREATE TYPE "report_reason" AS ENUM ('SPAM', 'SCAM', 'INACCURATE_INFORMATION', 'DUPLICATE_LISTING', 'HARASSMENT', 'PROHIBITED_CONTENT', 'OTHER');

-- CreateEnum
CREATE TYPE "report_status" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "notification_channel" AS ENUM ('EMAIL', 'WHATSAPP', 'IN_APP');

-- CreateEnum
CREATE TYPE "notification_status" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "payment_provider" AS ENUM ('RAZORPAY', 'CASHFREE', 'PHONEPE', 'OTHER');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'PARTIALLY_REFUNDED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "payment_purpose" AS ENUM ('LISTING_PROMOTION', 'SUBSCRIPTION', 'SERVICE_PROVIDER_PLAN', 'LEAD_CREDIT', 'OTHER');

-- CreateEnum
CREATE TYPE "billing_period" AS ENUM ('MONTHLY', 'QUARTERLY', 'YEARLY', 'ONE_TIME');

-- CreateEnum
CREATE TYPE "subscription_status" AS ENUM ('PENDING', 'ACTIVE', 'PAUSED', 'CANCELLED', 'EXPIRED', 'PAST_DUE');

-- CreateEnum
CREATE TYPE "promotion_type" AS ENUM ('FEATURED', 'BOOSTED', 'SPONSORED');

-- CreateEnum
CREATE TYPE "promotion_status" AS ENUM ('PENDING', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "ticker_campaign_status" AS ENUM ('DRAFT', 'SCHEDULED', 'PAUSED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "refund_status" AS ENUM ('PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "auth_token_purpose" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "phone_verification_status" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "phone_verification_request_status" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "phone_verification_provider" AS ENUM ('MANUAL', 'FIREBASE', 'WHATSAPP');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320),
    "phone" VARCHAR(32),
    "phone_number_normalized" VARCHAR(32),
    "phone_verification_status" "phone_verification_status" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "phone_verification_provider" "phone_verification_provider",
    "password_hash" VARCHAR(255),
    "status" "user_status" NOT NULL DEFAULT 'PENDING',
    "session_version" INTEGER NOT NULL DEFAULT 0,
    "email_verified_at" TIMESTAMPTZ(6),
    "phone_verified_at" TIMESTAMPTZ(6),
    "phone_verified_by_id" UUID,
    "phone_verification_updated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" UUID NOT NULL,
    "role" "user_role" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role")
);

-- CreateTable
CREATE TABLE "admin_access_scopes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "permission" "admin_permission" NOT NULL,
    "scope_type" "admin_scope_type" NOT NULL,
    "country_code" CHAR(2),
    "state_code" VARCHAR(12),
    "city_name" VARCHAR(120),
    "granted_by" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_access_scopes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_invitations" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "invited_by" UUID NOT NULL,
    "accepted_by" UUID,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "accepted_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "user_id" UUID NOT NULL,
    "username" VARCHAR(80) NOT NULL,
    "full_name" VARCHAR(160) NOT NULL,
    "profile_image_key" VARCHAR(512),
    "bio" TEXT,
    "address" TEXT,
    "country_code" CHAR(2) NOT NULL,
    "country_name" VARCHAR(120) NOT NULL,
    "state_code" VARCHAR(12) NOT NULL,
    "state_name" VARCHAR(120) NOT NULL,
    "city_name" VARCHAR(120) NOT NULL,
    "locality_id" UUID,
    "business_name" VARCHAR(200),
    "business_type" VARCHAR(120),
    "business_registration_reference" VARCHAR(160),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "preferred_language" "preferred_language" NOT NULL DEFAULT 'EN',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "user_verifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "country_code" CHAR(2),
    "state_code" VARCHAR(12),
    "city_name" VARCHAR(120),
    "verification_type" "verification_type" NOT NULL,
    "status" "verification_status" NOT NULL DEFAULT 'PENDING',
    "submitted_at" TIMESTAMPTZ(6),
    "reviewed_at" TIMESTAMPTZ(6),
    "reviewed_by" UUID,
    "rejection_reason" TEXT,
    "expires_at" TIMESTAMPTZ(6),
    "business_type" VARCHAR(120),
    "registry_name" VARCHAR(160),
    "registry_reference" VARCHAR(160),
    "registry_result" VARCHAR(160),
    "consent_at" TIMESTAMPTZ(6),
    "consent_notice_version" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_documents" (
    "id" UUID NOT NULL,
    "verification_id" UUID,
    "listing_authorization_id" UUID,
    "document_type" "verification_document_type" NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "original_filename" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(160) NOT NULL,
    "file_size" BIGINT NOT NULL,
    "document_number_encrypted" TEXT,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "superseded_at" TIMESTAMPTZ(6),

    CONSTRAINT "verification_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_authorizations" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "submitter_user_id" UUID NOT NULL,
    "authority_type" "listing_authority_type" NOT NULL,
    "status" "listing_authorization_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "owner_confirmation_at" TIMESTAMPTZ(6),
    "rejection_reason" TEXT,
    "consent_at" TIMESTAMPTZ(6),
    "consent_notice_version" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "listing_authorizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "localities" (
    "id" UUID NOT NULL,
    "country_code" CHAR(2) NOT NULL,
    "state_code" VARCHAR(12) NOT NULL,
    "city_name" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "aliases" JSONB NOT NULL DEFAULT '[]',
    "postal_code" VARCHAR(20),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "localities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_listings" (
    "id" UUID NOT NULL,
    "seller_user_id" UUID NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "description" TEXT NOT NULL,
    "condition" VARCHAR(120) NOT NULL,
    "category_details" JSONB NOT NULL,
    "offer" JSONB NOT NULL,
    "moderation_reason" TEXT,
    "country_code" CHAR(2) NOT NULL,
    "country_name" VARCHAR(120) NOT NULL,
    "state_code" VARCHAR(12) NOT NULL,
    "state_name" VARCHAR(120) NOT NULL,
    "city_name" VARCHAR(120) NOT NULL,
    "locality_id" UUID,
    "availability" VARCHAR(500),
    "status" "goods_listing_status" NOT NULL DEFAULT 'DRAFT',
    "duplicate_match_revision" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "goods_listings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "goods_listings_category_details_object_check"
        CHECK (jsonb_typeof("category_details") = 'object'),
    CONSTRAINT "goods_listings_offer_object_check"
        CHECK (jsonb_typeof("offer") = 'object')
);

-- CreateTable
CREATE TABLE "goods_duplicate_decisions" (
    "id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "source_updated_at" TIMESTAMPTZ(6) NOT NULL,
    "candidate_updated_at" TIMESTAMPTZ(6) NOT NULL,
    "source_revision" INTEGER NOT NULL,
    "candidate_revision" INTEGER NOT NULL,
    "outcome" VARCHAR(32) NOT NULL,
    "reason" TEXT NOT NULL,
    "reviewed_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "goods_duplicate_decisions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "goods_duplicate_decisions_distinct_check" CHECK ("source_id" <> "candidate_id"),
    CONSTRAINT "goods_duplicate_decisions_outcome_check" CHECK ("outcome" IN ('SAME_ITEM', 'DIFFERENT_ITEMS'))
);

-- CreateTable
CREATE TABLE "property_types" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "attributes_schema" JSONB NOT NULL DEFAULT '{}',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_type_purposes" (
    "property_type_id" UUID NOT NULL,
    "purpose" "property_purpose" NOT NULL,

    CONSTRAINT "property_type_purposes_pkey" PRIMARY KEY ("property_type_id","purpose")
);

-- CreateTable
CREATE TABLE "listings" (
    "id" UUID NOT NULL,
    "seller_user_id" UUID NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "slug" VARCHAR(240) NOT NULL,
    "description" TEXT NOT NULL,
    "purpose" "property_purpose" NOT NULL,
    "property_type_id" UUID NOT NULL,
    "country_code" CHAR(2) NOT NULL,
    "country_name" VARCHAR(120) NOT NULL,
    "state_code" VARCHAR(12) NOT NULL,
    "state_name" VARCHAR(120) NOT NULL,
    "city_name" VARCHAR(120) NOT NULL,
    "locality_id" UUID,
    "address" TEXT,
    "location" geography(Point, 4326),
    "price" BIGINT,
    "price_type" "price_type" NOT NULL,
    "negotiable" BOOLEAN NOT NULL DEFAULT false,
    "area_value" DECIMAL(14,2),
    "area_unit" "area_unit",
    "area_basis" "area_basis" NOT NULL DEFAULT 'UNSPECIFIED',
    "area_sqm_normalized" DECIMAL(14,4),
    "duplicate_match_revision" INTEGER NOT NULL DEFAULT 0,
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "furnishing" "furnishing",
    "status" "listing_status" NOT NULL DEFAULT 'DRAFT',
    "authority_attested_at" TIMESTAMPTZ(6),
    "authority_attestation_version" VARCHAR(80),
    "published_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "last_confirmed_available_at" TIMESTAMPTZ(6),
    "sold_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_details" (
    "listing_id" UUID NOT NULL,
    "availability_date" DATE,
    "deposit_amount_inr" BIGINT,
    "maintenance_amount_inr" BIGINT,
    "maintenance_included" BOOLEAN,
    "brokerage_amount_inr" BIGINT,
    "brokerage_disclosure" "brokerage_disclosure" NOT NULL DEFAULT 'UNKNOWN',
    "pg_price_basis" "pg_price_basis",
    "pg_sharing_capacity" INTEGER,
    "pg_meals" "pg_meals",
    "tenant_preferences" JSONB,
    "rera_registration_number" VARCHAR(100),
    "plot_dimensions" VARCHAR(120),
    "facing" "facing_direction",
    "road_width" DECIMAL(10,2),
    "floor_number" INTEGER,
    "total_floors" INTEGER,
    "construction_year" INTEGER,
    "possession_status" "possession_status",
    "parking" BOOLEAN,
    "gated_community" BOOLEAN,
    "additional_attributes" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "property_details_pkey" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "listing_images" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_cover" BOOLEAN NOT NULL DEFAULT false,
    "width" INTEGER,
    "height" INTEGER,
    "perceptual_hash" VARCHAR(128),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_duplicate_candidates" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "candidate_listing_id" UUID NOT NULL,
    "generation" INTEGER NOT NULL DEFAULT 0,
    "first_match_revision" INTEGER NOT NULL DEFAULT 0,
    "second_match_revision" INTEGER NOT NULL DEFAULT 0,
    "similarity_score" DECIMAL(5,4) NOT NULL,
    "matched_signals" JSONB NOT NULL DEFAULT '{}',
    "review_status" "duplicate_review_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by" UUID,
    "review_reason" TEXT,
    "rejected_listing_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_duplicate_candidates_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "duplicate_rejected_listing_pair_check"
        CHECK ("rejected_listing_id" IS NULL OR "rejected_listing_id" IN ("listing_id", "candidate_listing_id"))
);

-- CreateTable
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

    CONSTRAINT "listing_duplicate_appeals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_features" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "category" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "listing_features_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_feature_values" (
    "listing_id" UUID NOT NULL,
    "feature_id" UUID NOT NULL,

    CONSTRAINT "listing_feature_values_pkey" PRIMARY KEY ("listing_id","feature_id")
);

-- CreateTable
CREATE TABLE "enquiries" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "seller_user_id" UUID NOT NULL,
    "customer_user_id" UUID,
    "customer_name" VARCHAR(160) NOT NULL,
    "customer_phone" VARCHAR(32) NOT NULL,
    "customer_email" VARCHAR(320),
    "message" TEXT,
    "consent" BOOLEAN NOT NULL,
    "consent_at" TIMESTAMPTZ(6) NOT NULL,
    "consent_notice_version" VARCHAR(80) NOT NULL,
    "admin_access_consent" BOOLEAN NOT NULL DEFAULT false,
    "marketing_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "marketing_opt_in_at" TIMESTAMPTZ(6),
    "contact_revealed_at" TIMESTAMPTZ(6),
    "seller_response_status" "enquiry_response_status" NOT NULL DEFAULT 'NEW',
    "source" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_enquiries" (
    "id" UUID NOT NULL,
    "goods_listing_id" UUID NOT NULL,
    "seller_user_id" UUID NOT NULL,
    "customer_user_id" UUID,
    "customer_name" VARCHAR(160) NOT NULL,
    "customer_phone" VARCHAR(32) NOT NULL,
    "customer_email" VARCHAR(320),
    "message" TEXT,
    "consent" BOOLEAN NOT NULL,
    "consent_at" TIMESTAMPTZ(6) NOT NULL,
    "consent_notice_version" VARCHAR(80) NOT NULL,
    "marketing_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "marketing_opt_in_at" TIMESTAMPTZ(6),
    "contact_revealed_at" TIMESTAMPTZ(6) NOT NULL,
    "seller_response_status" "enquiry_response_status" NOT NULL DEFAULT 'NEW',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "goods_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_views" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "user_id" UUID,
    "anonymous_id" VARCHAR(128),
    "session_id" VARCHAR(128),
    "source" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_listings" (
    "user_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_listings_pkey" PRIMARY KEY ("user_id","listing_id")
);

-- CreateTable
CREATE TABLE "saved_searches" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "criteria" JSONB NOT NULL,
    "alert_frequency" "alert_frequency" NOT NULL DEFAULT 'OFF',
    "last_notified_at" TIMESTAMPTZ(6),
    "last_checked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viewing_requests" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "customer_user_id" UUID,
    "seller_user_id" UUID NOT NULL,
    "requested_time_windows" JSONB NOT NULL,
    "status" "viewing_request_status" NOT NULL DEFAULT 'REQUESTED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "viewing_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "privacy_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "request_type" "privacy_request_type" NOT NULL,
    "details" VARCHAR(2000),
    "status" "privacy_request_status" NOT NULL DEFAULT 'OPEN',
    "status_reason" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),

    CONSTRAINT "privacy_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "reviewer_user_id" UUID NOT NULL,
    "reviewed_user_id" UUID NOT NULL,
    "context_type" "review_context_type" NOT NULL,
    "context_id" UUID NOT NULL,
    "listing_id" UUID,
    "service_id" UUID,
    "rating" SMALLINT NOT NULL,
    "review" TEXT,
    "status" "review_status" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reviews_rating_range_check"
        CHECK ("rating" BETWEEN 1 AND 5),
    CONSTRAINT "reviews_no_self_review_check"
        CHECK ("reviewer_user_id" <> "reviewed_user_id"),
    CONSTRAINT "reviews_context_target_check"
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
        )
);

-- CreateTable
CREATE TABLE "service_categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "icon" VARCHAR(160),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" UUID NOT NULL,
    "provider_user_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "price_type" "service_price_type" NOT NULL,
    "starting_price" BIGINT,
    "service_area" JSONB NOT NULL,
    "status" "service_status" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_enquiries" (
    "id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "provider_user_id" UUID NOT NULL,
    "customer_user_id" UUID NOT NULL,
    "message" TEXT,
    "consent" BOOLEAN NOT NULL,
    "consent_at" TIMESTAMPTZ(6) NOT NULL,
    "consent_notice_version" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_enquiries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "service_enquiries_consent_notice_version_check"
        CHECK (length(trim("consent_notice_version")) > 0),
    CONSTRAINT "service_enquiries_consent_check"
        CHECK ("consent" = true),
    CONSTRAINT "service_enquiries_message_length_check"
        CHECK ("message" IS NULL OR length("message") <= 2000)
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "reporter_user_id" UUID,
    "target_type" "report_target_type" NOT NULL,
    "target_id" UUID NOT NULL,
    "reason" "report_reason" NOT NULL,
    "description" TEXT,
    "status" "report_status" NOT NULL DEFAULT 'OPEN',
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "channel" "notification_channel" NOT NULL,
    "type" VARCHAR(120) NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "notification_status" NOT NULL DEFAULT 'PENDING',
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_user_id" UUID,
    "action" VARCHAR(120) NOT NULL,
    "entity_type" VARCHAR(120) NOT NULL,
    "entity_id" UUID,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "ip_address" INET,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" UUID NOT NULL,
    "aggregate_type" VARCHAR(120) NOT NULL,
    "aggregate_id" UUID NOT NULL,
    "event_type" VARCHAR(160) NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "processed_at" TIMESTAMPTZ(6),
    "last_error_code" VARCHAR(120),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "id" UUID NOT NULL,
    "actor_user_id" UUID,
    "scope_hash" VARCHAR(128) NOT NULL,
    "key_hash" VARCHAR(128) NOT NULL,
    "operation" VARCHAR(160) NOT NULL,
    "response_reference" VARCHAR(512),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "price_paise" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'INR',
    "billing_period" "billing_period" NOT NULL,
    "listing_limit" INTEGER,
    "featured_credits" INTEGER NOT NULL DEFAULT 0,
    "features" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "subscription_status" NOT NULL DEFAULT 'PENDING',
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "provider_subscription_id" VARCHAR(200),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotions" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "promotion_type" "promotion_type" NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "promotion_status" NOT NULL DEFAULT 'PENDING',
    "payment_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "subscription_id" UUID,
    "provider" "payment_provider" NOT NULL,
    "provider_order_id" VARCHAR(200) NOT NULL,
    "provider_payment_id" VARCHAR(200),
    "amount_paise" BIGINT NOT NULL,
    "fee_paise" BIGINT,
    "currency" CHAR(3) NOT NULL DEFAULT 'INR',
    "status" "payment_status" NOT NULL DEFAULT 'PENDING',
    "purpose" "payment_purpose" NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "paid_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "provider_refund_id" VARCHAR(200),
    "amount_paise" BIGINT NOT NULL,
    "status" "refund_status" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticker_campaigns" (
    "id" UUID NOT NULL,
    "advertiser" VARCHAR(160) NOT NULL,
    "title_en" VARCHAR(120) NOT NULL,
    "title_pa" VARCHAR(120) NOT NULL,
    "title_hi" VARCHAR(120) NOT NULL,
    "href" VARCHAR(2048) NOT NULL,
    "open_in_new_tab" BOOLEAN NOT NULL DEFAULT false,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "ticker_campaign_status" NOT NULL DEFAULT 'DRAFT',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ticker_campaigns_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ticker_campaigns_dates_check" CHECK ("ends_at" > "starts_at")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "device_label" VARCHAR(160),
    "is_admin_session" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "absolute_expires_at" TIMESTAMPTZ(6) NOT NULL DEFAULT (CURRENT_TIMESTAMP + '30 days'::interval),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_code_limits" (
    "identity_hash" CHAR(64) NOT NULL,
    "attempts" INTEGER NOT NULL,
    "window_start" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "login_code_limits_pkey" PRIMARY KEY ("identity_hash")
);

-- CreateTable
CREATE TABLE "email_login_codes" (
    "user_id" UUID NOT NULL,
    "code_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "email_login_codes_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "auth_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "purpose" "auth_token_purpose" NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phone_verification_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "phone_number" VARCHAR(32) NOT NULL,
    "phone_number_normalized" VARCHAR(32) NOT NULL,
    "provider" "phone_verification_provider" NOT NULL DEFAULT 'MANUAL',
    "status" "phone_verification_request_status" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "phone_verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_phone_verification_status_idx" ON "users"("phone_verification_status");

-- CreateIndex
CREATE INDEX "users_phone_number_normalized_idx" ON "users"("phone_number_normalized");

-- CreateIndex
CREATE INDEX "phone_verification_requests_user_id_created_at_idx" ON "phone_verification_requests"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "phone_verification_requests_status_created_at_idx" ON "phone_verification_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "phone_verification_requests_phone_number_normalized_created_idx" ON "phone_verification_requests"("phone_number_normalized", "created_at");

-- CreateIndex
CREATE INDEX "phone_verification_requests_reviewed_by_id_idx" ON "phone_verification_requests"("reviewed_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "phone_verification_requests_one_pending_per_user_idx" ON "phone_verification_requests"("user_id") WHERE "status" = 'PENDING';

-- CreateIndex
CREATE UNIQUE INDEX "phone_verification_requests_one_pending_per_phone_idx" ON "phone_verification_requests"("phone_number_normalized") WHERE "status" = 'PENDING';

-- CreateIndex
CREATE INDEX "user_roles_role_idx" ON "user_roles"("role");

-- CreateIndex
CREATE INDEX "admin_access_scopes_user_id_permission_expires_at_idx" ON "admin_access_scopes"("user_id", "permission", "expires_at");

-- CreateIndex
CREATE INDEX "admin_access_scopes_scope_type_country_code_state_code_city_idx" ON "admin_access_scopes"("scope_type", "country_code", "state_code", "city_name");

-- CreateIndex
CREATE UNIQUE INDEX "admin_invitations_token_hash_key" ON "admin_invitations"("token_hash");

-- CreateIndex
CREATE INDEX "admin_invitations_email_expires_at_idx" ON "admin_invitations"("email", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_username_key" ON "user_profiles"("username");

-- CreateIndex
CREATE INDEX "user_profiles_country_code_state_code_city_name_idx" ON "user_profiles"("country_code", "state_code", "city_name");

-- CreateIndex
CREATE INDEX "user_profiles_locality_id_idx" ON "user_profiles"("locality_id");

-- CreateIndex
CREATE INDEX "user_verifications_user_id_verification_type_created_at_idx" ON "user_verifications"("user_id", "verification_type", "created_at");

-- CreateIndex
CREATE INDEX "user_verifications_status_expires_at_idx" ON "user_verifications"("status", "expires_at");

-- CreateIndex
CREATE INDEX "user_verifications_reviewed_by_reviewed_at_idx" ON "user_verifications"("reviewed_by", "reviewed_at");

-- CreateIndex
CREATE INDEX "user_verifications_country_code_state_code_city_name_status_idx" ON "user_verifications"("country_code", "state_code", "city_name", "status");

-- CreateIndex
CREATE UNIQUE INDEX "verification_documents_storage_key_key" ON "verification_documents"("storage_key");

-- CreateIndex
CREATE INDEX "verification_documents_verification_id_idx" ON "verification_documents"("verification_id");

-- CreateIndex
CREATE INDEX "verification_documents_verification_id_superseded_at_idx" ON "verification_documents"("verification_id", "superseded_at");

-- CreateIndex
CREATE INDEX "verification_documents_listing_authorization_id_idx" ON "verification_documents"("listing_authorization_id");

-- CreateIndex
CREATE INDEX "listing_authorizations_listing_id_status_created_at_idx" ON "listing_authorizations"("listing_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "listing_authorizations_submitter_user_id_created_at_idx" ON "listing_authorizations"("submitter_user_id", "created_at");

-- CreateIndex
CREATE INDEX "listing_authorizations_reviewed_by_reviewed_at_idx" ON "listing_authorizations"("reviewed_by", "reviewed_at");

-- CreateIndex
CREATE INDEX "localities_country_code_state_code_city_name_is_active_idx" ON "localities"("country_code", "state_code", "city_name", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "localities_country_code_state_code_city_name_slug_key" ON "localities"("country_code", "state_code", "city_name", "slug");

-- CreateIndex
CREATE INDEX "goods_listings_seller_user_id_status_created_at_idx" ON "goods_listings"("seller_user_id", "status", "created_at");
CREATE INDEX "goods_listings_expires_at_status_idx" ON "goods_listings"("expires_at", "status");
CREATE INDEX "goods_listings_status_country_code_state_code_city_name_idx" ON "goods_listings"("status", "country_code", "state_code", "city_name");

-- Public discovery partial indexes
CREATE INDEX "goods_listings_public_title_trgm_idx"
  ON "goods_listings" USING GIN ("title" gin_trgm_ops)
  WHERE "status" = 'PUBLISHED' AND "deleted_at" IS NULL;
CREATE INDEX "goods_listings_public_description_trgm_idx"
  ON "goods_listings" USING GIN ("description" gin_trgm_ops)
  WHERE "status" = 'PUBLISHED' AND "deleted_at" IS NULL;
CREATE INDEX "goods_listings_public_created_order_idx"
  ON "goods_listings" ("created_at" DESC, "id" DESC)
  WHERE "status" = 'PUBLISHED' AND "deleted_at" IS NULL;
CREATE UNIQUE INDEX "goods_duplicate_decisions_versions_key" ON "goods_duplicate_decisions"("source_id", "candidate_id", "source_updated_at", "candidate_updated_at", "source_revision", "candidate_revision");
CREATE INDEX "goods_duplicate_decisions_candidate_id_idx" ON "goods_duplicate_decisions"("candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "property_types_slug_key" ON "property_types"("slug");

-- CreateIndex
CREATE INDEX "property_types_is_active_sort_order_idx" ON "property_types"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "listings_slug_key" ON "listings"("slug");

-- CreateIndex
CREATE INDEX "listings_status_purpose_property_type_id_city_name_idx" ON "listings"("status", "purpose", "property_type_id", "city_name");

-- CreateIndex
CREATE INDEX "listings_status_country_code_state_code_city_name_idx" ON "listings"("status", "country_code", "state_code", "city_name");

-- CreateIndex
CREATE INDEX "listings_status_locality_id_price_idx" ON "listings"("status", "locality_id", "price");

-- CreateIndex
CREATE INDEX "listings_status_created_at_idx" ON "listings"("status", "created_at");

-- CreateIndex
CREATE INDEX "listings_seller_user_id_status_idx" ON "listings"("seller_user_id", "status");

-- CreateIndex
CREATE INDEX "listings_expires_at_status_idx" ON "listings"("expires_at", "status");

CREATE INDEX "listings_public_published_order_idx"
  ON "listings" ("published_at" DESC, "id" DESC)
  WHERE "status" = 'PUBLISHED' AND "deleted_at" IS NULL;

-- CreateIndex
CREATE INDEX "listing_images_listing_id_is_cover_idx" ON "listing_images"("listing_id", "is_cover");

-- CreateIndex
CREATE INDEX "listing_images_perceptual_hash_idx" ON "listing_images"("perceptual_hash");

-- CreateIndex
CREATE UNIQUE INDEX "listing_images_listing_id_sort_order_key" ON "listing_images"("listing_id", "sort_order");

-- CreateIndex
CREATE INDEX "listing_duplicate_candidates_review_status_created_at_idx" ON "listing_duplicate_candidates"("review_status", "created_at");

-- CreateIndex
CREATE INDEX "listing_duplicate_candidates_candidate_listing_id_idx" ON "listing_duplicate_candidates"("candidate_listing_id");

-- CreateIndex
CREATE INDEX "listing_duplicate_candidates_rejected_listing_id_idx" ON "listing_duplicate_candidates"("rejected_listing_id");

-- CreateIndex
CREATE UNIQUE INDEX "listing_duplicate_candidates_pair_generation_key" ON "listing_duplicate_candidates"("listing_id", "candidate_listing_id", "generation");

-- CreateIndex
CREATE UNIQUE INDEX "listing_duplicate_candidates_one_pending_pair_idx" ON "listing_duplicate_candidates" ("listing_id", "candidate_listing_id") WHERE "review_status" = 'PENDING';

-- CreateIndex
CREATE INDEX "listing_duplicate_appeals_status_created_at_idx" ON "listing_duplicate_appeals"("status", "created_at");

-- CreateIndex
CREATE INDEX "listing_duplicate_appeals_seller_id_created_at_idx" ON "listing_duplicate_appeals"("seller_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "listing_duplicate_appeals_one_pending_idx" ON "listing_duplicate_appeals"("candidate_id") WHERE "status" = 'PENDING';

-- CreateIndex
CREATE UNIQUE INDEX "listing_features_slug_key" ON "listing_features"("slug");

-- CreateIndex
CREATE INDEX "listing_feature_values_feature_id_listing_id_idx" ON "listing_feature_values"("feature_id", "listing_id");

-- CreateIndex
CREATE INDEX "enquiries_listing_id_created_at_idx" ON "enquiries"("listing_id", "created_at");

-- CreateIndex
CREATE INDEX "enquiries_seller_user_id_seller_response_status_created_at_idx" ON "enquiries"("seller_user_id", "seller_response_status", "created_at");

-- CreateIndex
CREATE INDEX "enquiries_customer_user_id_created_at_idx" ON "enquiries"("customer_user_id", "created_at");

-- CreateIndex
CREATE INDEX "enquiries_customer_phone_created_at_idx" ON "enquiries"("customer_phone", "created_at");

CREATE INDEX "goods_enquiries_goods_listing_id_created_at_idx" ON "goods_enquiries"("goods_listing_id", "created_at");
CREATE INDEX "goods_enquiries_seller_status_created_idx" ON "goods_enquiries"("seller_user_id", "seller_response_status", "created_at");
CREATE INDEX "goods_enquiries_customer_user_id_created_at_idx" ON "goods_enquiries"("customer_user_id", "created_at");
CREATE INDEX "goods_enquiries_customer_phone_created_at_idx" ON "goods_enquiries"("customer_phone", "created_at");

-- CreateIndex
CREATE INDEX "listing_views_listing_id_created_at_idx" ON "listing_views"("listing_id", "created_at");

-- CreateIndex
CREATE INDEX "listing_views_user_id_created_at_idx" ON "listing_views"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "listing_views_created_at_idx" ON "listing_views"("created_at");

-- CreateIndex
CREATE INDEX "saved_listings_listing_id_idx" ON "saved_listings"("listing_id");

-- CreateIndex
CREATE INDEX "saved_searches_user_id_alert_frequency_idx" ON "saved_searches"("user_id", "alert_frequency");

-- CreateIndex
CREATE INDEX "saved_searches_alert_frequency_last_checked_at_idx" ON "saved_searches"("alert_frequency", "last_checked_at");

-- CreateIndex
CREATE INDEX "viewing_requests_seller_user_id_status_created_at_idx" ON "viewing_requests"("seller_user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "viewing_requests_customer_user_id_created_at_idx" ON "viewing_requests"("customer_user_id", "created_at");

-- CreateIndex
CREATE INDEX "viewing_requests_listing_id_status_idx" ON "viewing_requests"("listing_id", "status");

-- CreateIndex
CREATE INDEX "privacy_requests_status_created_at_idx" ON "privacy_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "privacy_requests_user_id_created_at_idx" ON "privacy_requests"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "reviews_reviewed_user_id_status_created_at_idx" ON "reviews"("reviewed_user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "reviews_listing_id_status_idx" ON "reviews"("listing_id", "status");

-- CreateIndex
CREATE INDEX "reviews_service_id_status_idx" ON "reviews"("service_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_reviewer_user_id_context_type_context_id_key" ON "reviews"("reviewer_user_id", "context_type", "context_id");

-- CreateIndex
CREATE UNIQUE INDEX "service_categories_slug_key" ON "service_categories"("slug");

-- CreateIndex
CREATE INDEX "service_categories_is_active_name_idx" ON "service_categories"("is_active", "name");

-- CreateIndex
CREATE INDEX "services_provider_user_id_status_idx" ON "services"("provider_user_id", "status");

-- CreateIndex
CREATE INDEX "services_category_id_status_idx" ON "services"("category_id", "status");

CREATE INDEX "services_public_service_area_gin_idx"
  ON "services" USING GIN ("service_area" jsonb_path_ops)
  WHERE "status" = 'PUBLISHED' AND "deleted_at" IS NULL;

-- CreateIndex
CREATE INDEX "service_enquiries_provider_user_id_created_at_idx" ON "service_enquiries"("provider_user_id", "created_at");

-- CreateIndex
CREATE INDEX "service_enquiries_service_id_customer_user_id_created_at_idx" ON "service_enquiries"("service_id", "customer_user_id", "created_at");

-- CreateIndex
CREATE INDEX "reports_target_type_target_id_idx" ON "reports"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "reports_reporter_user_id_created_at_idx" ON "reports"("reporter_user_id", "created_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_status_created_at_idx" ON "notifications"("user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "notifications_status_created_at_idx" ON "notifications"("status", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "outbox_events_processed_at_available_at_idx" ON "outbox_events"("processed_at", "available_at");

-- CreateIndex
CREATE INDEX "outbox_events_aggregate_type_aggregate_id_created_at_idx" ON "outbox_events"("aggregate_type", "aggregate_id", "created_at");

-- CreateIndex
CREATE INDEX "idempotency_keys_expires_at_idx" ON "idempotency_keys"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_scope_hash_key_hash_key" ON "idempotency_keys"("scope_hash", "key_hash");

-- CreateIndex
CREATE UNIQUE INDEX "plans_name_key" ON "plans"("name");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_provider_subscription_id_key" ON "subscriptions"("provider_subscription_id");

-- CreateIndex
CREATE INDEX "subscriptions_user_id_status_ends_at_idx" ON "subscriptions"("user_id", "status", "ends_at");

-- CreateIndex
CREATE INDEX "subscriptions_plan_id_status_idx" ON "subscriptions"("plan_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "promotions_payment_id_key" ON "promotions"("payment_id");

-- CreateIndex
CREATE INDEX "promotions_listing_id_status_starts_at_ends_at_idx" ON "promotions"("listing_id", "status", "starts_at", "ends_at");

-- CreateIndex
CREATE INDEX "promotions_user_id_created_at_idx" ON "promotions"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "payments_user_id_created_at_idx" ON "payments"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "payments_status_created_at_idx" ON "payments"("status", "created_at");

-- CreateIndex
CREATE INDEX "payments_purpose_status_idx" ON "payments"("purpose", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_provider_order_id_key" ON "payments"("provider", "provider_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_provider_payment_id_key" ON "payments"("provider", "provider_payment_id");

-- CreateIndex
CREATE INDEX "refunds_status_created_at_idx" ON "refunds"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "refunds_payment_id_provider_refund_id_key" ON "refunds"("payment_id", "provider_refund_id");

-- CreateIndex
CREATE INDEX "ticker_campaigns_status_starts_at_ends_at_sort_order_idx" ON "ticker_campaigns"("status", "starts_at", "ends_at", "sort_order");

-- CreateIndex
CREATE INDEX "ticker_campaigns_created_by_id_created_at_idx" ON "ticker_campaigns"("created_by_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_expires_at_idx" ON "refresh_tokens"("user_id", "expires_at");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_revoked_at_idx" ON "refresh_tokens"("expires_at", "revoked_at");

-- CreateIndex
CREATE INDEX "login_code_limits_window_start_idx" ON "login_code_limits"("window_start");

-- CreateIndex
CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "auth_tokens_user_id_purpose_expires_at_idx" ON "auth_tokens"("user_id", "purpose", "expires_at");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_access_scopes" ADD CONSTRAINT "admin_access_scopes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_access_scopes" ADD CONSTRAINT "admin_access_scopes_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_invitations" ADD CONSTRAINT "admin_invitations_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_invitations" ADD CONSTRAINT "admin_invitations_accepted_by_fkey" FOREIGN KEY ("accepted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_locality_id_fkey" FOREIGN KEY ("locality_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_verification_id_fkey" FOREIGN KEY ("verification_id") REFERENCES "user_verifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_documents" ADD CONSTRAINT "verification_documents_listing_authorization_id_fkey" FOREIGN KEY ("listing_authorization_id") REFERENCES "listing_authorizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_authorizations" ADD CONSTRAINT "listing_authorizations_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_authorizations" ADD CONSTRAINT "listing_authorizations_submitter_user_id_fkey" FOREIGN KEY ("submitter_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_authorizations" ADD CONSTRAINT "listing_authorizations_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_listings" ADD CONSTRAINT "goods_listings_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_listings" ADD CONSTRAINT "goods_listings_locality_id_fkey" FOREIGN KEY ("locality_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "goods_duplicate_decisions" ADD CONSTRAINT "goods_duplicate_decisions_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "goods_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "goods_duplicate_decisions" ADD CONSTRAINT "goods_duplicate_decisions_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "goods_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "goods_duplicate_decisions" ADD CONSTRAINT "goods_duplicate_decisions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_type_purposes" ADD CONSTRAINT "property_type_purposes_property_type_id_fkey" FOREIGN KEY ("property_type_id") REFERENCES "property_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_property_type_id_fkey" FOREIGN KEY ("property_type_id") REFERENCES "property_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_locality_id_fkey" FOREIGN KEY ("locality_id") REFERENCES "localities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_details" ADD CONSTRAINT "property_details_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_images" ADD CONSTRAINT "listing_images_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_candidates" ADD CONSTRAINT "listing_duplicate_candidates_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_candidates" ADD CONSTRAINT "listing_duplicate_candidates_candidate_listing_id_fkey" FOREIGN KEY ("candidate_listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_candidates" ADD CONSTRAINT "listing_duplicate_candidates_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_candidates" ADD CONSTRAINT "listing_duplicate_candidates_rejected_listing_id_fkey" FOREIGN KEY ("rejected_listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_appeals" ADD CONSTRAINT "listing_duplicate_appeals_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "listing_duplicate_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_appeals" ADD CONSTRAINT "listing_duplicate_appeals_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_appeals" ADD CONSTRAINT "listing_duplicate_appeals_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_duplicate_appeals" ADD CONSTRAINT "listing_duplicate_appeals_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_feature_values" ADD CONSTRAINT "listing_feature_values_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_feature_values" ADD CONSTRAINT "listing_feature_values_feature_id_fkey" FOREIGN KEY ("feature_id") REFERENCES "listing_features"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_customer_user_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "goods_enquiries" ADD CONSTRAINT "goods_enquiries_goods_listing_id_fkey" FOREIGN KEY ("goods_listing_id") REFERENCES "goods_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "goods_enquiries" ADD CONSTRAINT "goods_enquiries_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "goods_enquiries" ADD CONSTRAINT "goods_enquiries_customer_user_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_views" ADD CONSTRAINT "listing_views_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_views" ADD CONSTRAINT "listing_views_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_listings" ADD CONSTRAINT "saved_listings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_listings" ADD CONSTRAINT "saved_listings_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewing_requests" ADD CONSTRAINT "viewing_requests_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewing_requests" ADD CONSTRAINT "viewing_requests_customer_user_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewing_requests" ADD CONSTRAINT "viewing_requests_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewer_user_id_fkey" FOREIGN KEY ("reviewer_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewed_user_id_fkey" FOREIGN KEY ("reviewed_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_provider_user_id_fkey" FOREIGN KEY ("provider_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_enquiries" ADD CONSTRAINT "service_enquiries_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_enquiries" ADD CONSTRAINT "service_enquiries_provider_user_id_fkey" FOREIGN KEY ("provider_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_enquiries" ADD CONSTRAINT "service_enquiries_customer_user_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_user_id_fkey" FOREIGN KEY ("reporter_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticker_campaigns" ADD CONSTRAINT "ticker_campaigns_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_login_codes" ADD CONSTRAINT "email_login_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_phone_verified_by_id_fkey" FOREIGN KEY ("phone_verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phone_verification_requests" ADD CONSTRAINT "phone_verification_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phone_verification_requests" ADD CONSTRAINT "phone_verification_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "goods_images" (
    "id" UUID NOT NULL,
    "goods_id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_cover" BOOLEAN NOT NULL DEFAULT false,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goods_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "goods_images_storage_key_key" ON "goods_images"("storage_key");

-- CreateIndex
CREATE UNIQUE INDEX "goods_images_goods_id_sort_order_key" ON "goods_images"("goods_id", "sort_order");

-- CreateIndex
CREATE INDEX "goods_images_goods_id_is_cover_idx" ON "goods_images"("goods_id", "is_cover");

-- AddForeignKey
ALTER TABLE "goods_images" ADD CONSTRAINT "goods_images_goods_id_fkey" FOREIGN KEY ("goods_id") REFERENCES "goods_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
