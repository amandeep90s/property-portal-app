BEGIN;

DO $$
BEGIN
    IF (
        SELECT count(*) FROM property_types
        WHERE slug IN (
              'house', 'apartment-flat', 'villa', 'plot-land', 'builder-floor',
              'farmhouse', 'studio', 'pg', 'shop-showroom', 'office'
          )
    ) < 10 OR (
        SELECT count(*) FROM service_categories
        WHERE slug IN (
              'plumber', 'electrician', 'ac-installation-repair', 'painter',
              'home-cleaning', 'movers-packers', 'pest-control', 'carpenter',
              'architect', 'interior-designer', 'mason',
              'construction-contractor', 'flooring-tiling',
              'solar-installation-repair', 'waterproofing',
              'appliance-installation-repair', 'cctv-installation-repair',
              'bathroom-renovation', 'kitchen-renovation',
              'borewell-water-pump', 'gardening-landscaping', 'inverter-ups',
              'locksmith', 'property-surveyor'
          )
    ) < 24 OR (
        SELECT count(*) FROM localities
        WHERE country_code = 'IN'
          AND state_code = 'PB'
          AND city_name = 'Pathankot'
          AND slug IN (
              'model-town', 'dalhousie-road', 'dhangu-road',
              'jalandhar-bypass', 'gandhi-chowk', 'jammu-road', 'saili-road',
              'indira-colony'
          )
    ) < 8 THEN
        RAISE EXCEPTION 'Master data is missing or incomplete. Run pnpm db:seed:master (or pnpm db:setup/pnpm db:reset) before pnpm db:seed:demo.';
    END IF;
END $$;

-- DEMO_LISTING_COUNT
-- DEMO_PASSWORD_HASH

-- Remove the retired discovery-only seller accounts (demo-seller-NNN). Those
-- accounts had no password and could not sign in, so every listing they owned
-- was unreachable from the seller workflow. All demo listings now belong to the
-- verified owner and dealer logins created below.
CREATE TEMP TABLE seed_legacy_sellers ON COMMIT DROP AS
SELECT id FROM users WHERE email ~ '^demo-seller-[0-9]{3}@example\.test$';

CREATE TEMP TABLE seed_legacy_listings ON COMMIT DROP AS
SELECT id FROM listings WHERE seller_user_id IN (SELECT id FROM seed_legacy_sellers);

DELETE FROM listing_duplicate_appeals WHERE listing_id IN (SELECT id FROM seed_legacy_listings);
DELETE FROM listing_duplicate_appeals WHERE seller_id IN (SELECT id FROM seed_legacy_sellers);
DELETE FROM listing_duplicate_candidates
WHERE rejected_listing_id IN (SELECT id FROM seed_legacy_listings)
   OR listing_id IN (SELECT id FROM seed_legacy_listings)
   OR candidate_listing_id IN (SELECT id FROM seed_legacy_listings);
DELETE FROM promotions WHERE listing_id IN (SELECT id FROM seed_legacy_listings);
DELETE FROM enquiries WHERE listing_id IN (SELECT id FROM seed_legacy_listings);
DELETE FROM viewing_requests WHERE listing_id IN (SELECT id FROM seed_legacy_listings);
DELETE FROM listing_authorizations WHERE listing_id IN (SELECT id FROM seed_legacy_listings);
DELETE FROM listings WHERE id IN (SELECT id FROM seed_legacy_listings);

-- Retire the transitional single-listing demo slug replaced by the per-status set below.
DELETE FROM listing_authorizations WHERE listing_id IN (
    SELECT id FROM listings WHERE slug = 'demo-verified-owner-listing'
);
DELETE FROM listings WHERE slug = 'demo-verified-owner-listing';

DELETE FROM phone_verification_requests WHERE user_id IN (SELECT id FROM seed_legacy_sellers);
DELETE FROM refresh_tokens WHERE user_id IN (SELECT id FROM seed_legacy_sellers);
DELETE FROM user_verifications WHERE user_id IN (SELECT id FROM seed_legacy_sellers);
DELETE FROM user_roles WHERE user_id IN (SELECT id FROM seed_legacy_sellers);
DELETE FROM user_profiles WHERE user_id IN (SELECT id FROM seed_legacy_sellers);
DELETE FROM users WHERE id IN (SELECT id FROM seed_legacy_sellers);

-- Every demo account can sign in with the shared demo password.
-- The owner and dealer rows are deliberately complete: verified email, verified
-- phone and every verification dimension their account type can hold is
-- VERIFIED, so neither account shows a pending or outstanding check.
CREATE TEMP TABLE seed_login_accounts (
    id uuid PRIMARY KEY,
    email text NOT NULL,
    username text NOT NULL,
    full_name text NOT NULL,
    role user_role,
    phone_number text,
    phone_status phone_verification_status NOT NULL,
    identity_id uuid,
    business_id uuid,
    rera_id uuid
) ON COMMIT DROP;

INSERT INTO seed_login_accounts VALUES
    ('aa000000-0000-4000-8000-000000000001', 'demo-owner@example.test',
     'demo-login-owner', 'Demo Verified Owner', 'OWNER', '+919876540201', 'VERIFIED',
     'ab000000-0000-4000-8000-000000000001', NULL, NULL),
    ('aa000000-0000-4000-8000-000000000002', 'demo-dealer@example.test',
     'demo-login-dealer', 'Demo Verified Dealer', 'DEALER', '+919876540202', 'VERIFIED',
     'ab000000-0000-4000-8000-000000000002',
     'ab000000-0000-4000-8000-000000000003',
     'ab000000-0000-4000-8000-000000000004'),
    ('aa000000-0000-4000-8000-000000000003', 'demo-unverified-owner@example.test',
     'demo-login-unverified-owner', 'Demo Unverified Owner', 'OWNER', '+919876540203', 'PENDING',
     NULL, NULL, NULL),
    ('aa000000-0000-4000-8000-000000000004', 'demo-customer@example.test',
     'demo-login-customer', 'Demo Customer', NULL, NULL, 'NOT_SUBMITTED', NULL, NULL, NULL),
    ('aa000000-0000-4000-8000-000000000005', 'demo-provider@example.test',
     'demo-login-provider', 'Demo Verified Service Provider', 'SERVICE_PROVIDER', '+919876540205', 'VERIFIED',
     'ab000000-0000-4000-8000-000000000005', NULL, NULL),
    ('aa000000-0000-4000-8000-000000000006', 'demo-unverified-provider@example.test',
     'demo-login-unverified-provider', 'Demo Unverified Service Provider', 'SERVICE_PROVIDER', '+919876540206', 'REJECTED',
     NULL, NULL, NULL);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM users u JOIN seed_login_accounts s
          ON u.id = s.id OR u.email = s.email OR (s.phone_number IS NOT NULL AND u.phone = s.phone_number)
        WHERE u.id <> s.id OR u.email IS DISTINCT FROM s.email
    ) OR EXISTS (
        SELECT 1 FROM user_roles r JOIN seed_login_accounts s ON s.id = r.user_id
        WHERE r.role = 'ADMIN'
    ) OR EXISTS (
        SELECT 1 FROM user_verifications v JOIN seed_login_accounts s
          ON v.id = s.identity_id OR v.id = s.business_id OR v.id = s.rera_id
        WHERE v.user_id <> s.id
           OR (v.id = s.identity_id AND v.verification_type <> 'IDENTITY')
           OR (v.id = s.business_id AND v.verification_type <> 'DEALER_BUSINESS')
           OR (v.id = s.rera_id AND v.verification_type <> 'RERA_AGENT_REGISTRATION')
    ) THEN
        RAISE EXCEPTION 'Demo account identifiers conflict with existing data; resolve the conflict before seeding';
    END IF;
END $$;

DELETE FROM phone_verification_requests
WHERE user_id IN (SELECT id FROM seed_login_accounts);

INSERT INTO users (
    id, email, password_hash, status, email_verified_at, phone,
    phone_number_normalized, phone_verification_status,
    phone_verification_provider, phone_verified_at, phone_verification_updated_at,
    created_at, updated_at
)
SELECT id, email, current_setting('app.demo_password_hash'), 'ACTIVE', CURRENT_TIMESTAMP,
       CASE WHEN phone_status = 'VERIFIED' THEN phone_number END,
       phone_number, phone_status,
       CASE WHEN phone_number IS NOT NULL THEN 'MANUAL'::phone_verification_provider END,
       CASE WHEN phone_status = 'VERIFIED' THEN CURRENT_TIMESTAMP END,
       CASE WHEN phone_number IS NOT NULL THEN CURRENT_TIMESTAMP END,
       CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts
ON CONFLICT (id) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    status = 'ACTIVE',
    email_verified_at = EXCLUDED.email_verified_at,
    phone = EXCLUDED.phone,
    phone_number_normalized = EXCLUDED.phone_number_normalized,
    phone_verification_status = EXCLUDED.phone_verification_status,
    phone_verification_provider = EXCLUDED.phone_verification_provider,
    phone_verified_at = EXCLUDED.phone_verified_at,
    phone_verified_by_id = NULL,
    phone_verification_updated_at = EXCLUDED.phone_verification_updated_at,
    deleted_at = NULL,
    session_version = users.session_version + 1,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO phone_verification_requests (
    id, user_id, phone_number, phone_number_normalized, provider, status,
    rejection_reason, reviewed_at, created_at, updated_at
)
SELECT
    ('af000000-0000-4000-8000-' || lpad(row_number() OVER (ORDER BY id)::text, 12, '0'))::uuid,
    id, phone_number, phone_number, 'MANUAL'::phone_verification_provider,
    CASE WHEN phone_status = 'VERIFIED'
        THEN 'VERIFIED'::phone_verification_request_status
        ELSE phone_status::text::phone_verification_request_status
    END,
    CASE WHEN phone_status = 'REJECTED'
        THEN 'Demo request rejected; submit a reachable number for review.'
    END,
    CASE WHEN phone_status IN ('VERIFIED', 'REJECTED') THEN CURRENT_TIMESTAMP END,
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts
WHERE phone_number IS NOT NULL;

UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP
WHERE user_id IN (SELECT id FROM seed_login_accounts) AND revoked_at IS NULL;

INSERT INTO user_roles (user_id, role)
SELECT id, role FROM seed_login_accounts WHERE role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO user_profiles (
    user_id, username, full_name, country_code, country_name, state_code, state_name,
    city_name, locality_id, business_name, business_type, preferred_language, created_at, updated_at
)
SELECT account.id, account.username, account.full_name, 'IN', 'India', 'PB', 'Punjab', 'Pathankot',
       locality.id,
       CASE
           WHEN account.role = 'DEALER' THEN 'Demo Realty'
           WHEN account.role = 'SERVICE_PROVIDER' THEN 'Demo Pathankot Services'
       END,
       CASE
           WHEN account.role = 'DEALER' THEN 'REAL_ESTATE_AGENCY'
           WHEN account.role = 'SERVICE_PROVIDER' THEN 'SERVICE_BUSINESS'
       END,
       'EN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts AS account
LEFT JOIN localities AS locality
  ON locality.country_code = 'IN' AND locality.state_code = 'PB'
 AND locality.city_name = 'Pathankot' AND locality.slug = 'model-town'
 AND locality.is_active
ON CONFLICT (user_id) DO UPDATE SET
    username = EXCLUDED.username, full_name = EXCLUDED.full_name,
    country_code = EXCLUDED.country_code, country_name = EXCLUDED.country_name,
    state_code = EXCLUDED.state_code, state_name = EXCLUDED.state_name,
    city_name = EXCLUDED.city_name, locality_id = EXCLUDED.locality_id,
    business_name = EXCLUDED.business_name,
    business_type = EXCLUDED.business_type, updated_at = CURRENT_TIMESTAMP;

-- Identity for every seller/provider login that is meant to be verified,
-- dealer-business and RERA agent registration for the dealer. Each row is
-- VERIFIED with no expiry, so the seller onboarding page shows no pending work.
INSERT INTO user_verifications (
    id, user_id, country_code, state_code, city_name, verification_type, status,
    submitted_at, reviewed_at, expires_at, business_type, registry_name,
    registry_reference, registry_result, consent_at, consent_notice_version,
    created_at, updated_at
)
SELECT identity_id, id, 'IN', 'PB', 'Pathankot', 'IDENTITY'::verification_type,
       'VERIFIED'::verification_status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP,
       NULL::timestamptz, NULL::text, NULL::text, NULL::text, NULL::text,
       CURRENT_TIMESTAMP, 'verification-consent-v1',
       CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts WHERE identity_id IS NOT NULL
UNION ALL
SELECT business_id, id, 'IN', 'PB', 'Pathankot', 'DEALER_BUSINESS'::verification_type,
       'VERIFIED'::verification_status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL::timestamptz,
       'REAL_ESTATE_AGENCY', 'Demo Registry', 'DEMO-BUSINESS-0001', 'Synthetic match',
       CURRENT_TIMESTAMP, 'verification-consent-v1', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts WHERE business_id IS NOT NULL
UNION ALL
SELECT rera_id, id, 'IN', 'PB', 'Pathankot', 'RERA_AGENT_REGISTRATION'::verification_type,
       'VERIFIED'::verification_status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL::timestamptz,
       'REAL_ESTATE_AGENCY', 'Demo RERA Registry', 'DEMO-RERA-0001', 'Synthetic match',
       CURRENT_TIMESTAMP, 'verification-consent-v1', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts WHERE rera_id IS NOT NULL
ON CONFLICT (id) DO UPDATE SET
    status = 'VERIFIED',
    submitted_at = EXCLUDED.submitted_at,
    reviewed_at = CURRENT_TIMESTAMP,
    rejection_reason = NULL,
    expires_at = NULL,
    updated_at = CURRENT_TIMESTAMP;

-- Listings are staged in a temp table so authority rows and property details can
-- be derived from the same definitions.
CREATE TEMP TABLE seed_demo_listings (
    id uuid PRIMARY KEY,
    seller_user_id uuid NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    purpose property_purpose NOT NULL,
    property_type_slug text NOT NULL,
    locality_slug text NOT NULL,
    price bigint NOT NULL,
    price_type price_type NOT NULL,
    negotiable boolean NOT NULL,
    area_value numeric NOT NULL,
    area_basis area_basis NOT NULL,
    bedrooms integer,
    bathrooms integer,
    furnishing furnishing NOT NULL,
    status listing_status NOT NULL,
    authority_type listing_authority_type NOT NULL,
    published_age_days integer NOT NULL
) ON COMMIT DROP;

-- One listing per seller in each workflow state, so the seller drafts,
-- in-review, active and appeals pages all have content. The DRAFT rows hold
-- complete details and an approved authority but no photo: upload a photo and
-- the submit-for-review gate passes.
INSERT INTO seed_demo_listings VALUES
    ('ad000000-0000-4000-8000-000000000001', 'aa000000-0000-4000-8000-000000000001',
     'demo-owner-draft', 'Demo owner draft house for sale',
     'Synthetic owner draft with complete details and approved authority. Upload a photo to submit it for review.',
     'SALE', 'house', 'model-town', 4500000, 'TOTAL', true, 1200, 'BUILT_UP', 3, 2,
     'SEMI_FURNISHED', 'DRAFT', 'OWNER', 0),
    ('ad000000-0000-4000-8000-000000000002', 'aa000000-0000-4000-8000-000000000001',
     'demo-owner-published', 'Demo owner published villa for sale',
     'Synthetic published owner listing for public detail-page and enquiry testing.',
     'SALE', 'villa', 'dalhousie-road', 8200000, 'TOTAL', false, 2400, 'BUILT_UP', 4, 3,
     'FURNISHED', 'PUBLISHED', 'OWNER', 2),
    ('ad000000-0000-4000-8000-000000000003', 'aa000000-0000-4000-8000-000000000001',
     'demo-owner-in-review', 'Demo owner apartment awaiting review',
     'Synthetic owner listing queued for moderation so the in-review page and admin queue have content.',
     'RENT', 'apartment-flat', 'dhangu-road', 18000, 'MONTHLY', true, 1050, 'BUILT_UP', 2, 2,
     'SEMI_FURNISHED', 'PENDING_REVIEW', 'OWNER', 0),
    ('ad000000-0000-4000-8000-000000000004', 'aa000000-0000-4000-8000-000000000001',
     'demo-owner-rejected', 'Demo owner rejected builder floor',
     'Synthetic rejected owner listing so the appeals page has content.',
     'SALE', 'builder-floor', 'gandhi-chowk', 3900000, 'TOTAL', true, 1150, 'BUILT_UP', 3, 2,
     'SEMI_FURNISHED', 'REJECTED', 'OWNER', 0),
    ('ad000000-0000-4000-8000-000000000005', 'aa000000-0000-4000-8000-000000000002',
     'demo-dealer-draft', 'Demo dealer draft shop for lease',
     'Synthetic dealer draft with complete details and approved authority. Upload a photo to submit it for review.',
     'LEASE', 'shop-showroom', 'jammu-road', 240000, 'YEARLY', true, 650, 'BUILT_UP', NULL, NULL,
     'NOT_APPLICABLE', 'DRAFT', 'AUTHORIZED_DEALER', 0),
    ('ad000000-0000-4000-8000-000000000006', 'aa000000-0000-4000-8000-000000000002',
     'demo-dealer-published', 'Demo dealer published office for lease',
     'Synthetic published dealer listing for public detail-page and enquiry testing.',
     'LEASE', 'office', 'jalandhar-bypass', 420000, 'YEARLY', false, 1800, 'BUILT_UP', NULL, NULL,
     'NOT_APPLICABLE', 'PUBLISHED', 'AUTHORIZED_DEALER', 3),
    ('ad000000-0000-4000-8000-000000000007', 'aa000000-0000-4000-8000-000000000002',
     'demo-dealer-in-review', 'Demo dealer PG awaiting review',
     'Synthetic dealer listing queued for moderation so the in-review page and admin queue have content.',
     'PG', 'pg', 'saili-road', 7500, 'PER_BED_MONTH', false, 900, 'BUILT_UP', 3, 2,
     'FURNISHED', 'PENDING_REVIEW', 'AUTHORIZED_DEALER', 0),
    ('ad000000-0000-4000-8000-000000000008', 'aa000000-0000-4000-8000-000000000002',
     'demo-dealer-rejected', 'Demo dealer rejected plot',
     'Synthetic rejected dealer listing so the appeals page has content.',
     'SALE', 'plot-land', 'indira-colony', 2600000, 'TOTAL', true, 1800, 'PLOT', NULL, NULL,
     'NOT_APPLICABLE', 'REJECTED', 'AUTHORIZED_DEALER', 0);

-- Published discovery listings that fill the public search pages. They are
-- split between the verified owner and dealer, so every public listing belongs
-- to an account that can sign in and manage it.
INSERT INTO seed_demo_listings
WITH pathankot_localities AS (
    SELECT
        slug,
        row_number() OVER (ORDER BY slug) - 1 AS locality_index,
        count(*) OVER () AS locality_count
    FROM localities
    WHERE country_code = 'IN'
      AND state_code = 'PB'
      AND city_name = 'Pathankot'
      AND is_active
),
demo_listing_rows AS (
    SELECT
        listing_number,
        CASE (listing_number - 1) % 4
            WHEN 0 THEN 'SALE'
            WHEN 1 THEN 'RENT'
            WHEN 2 THEN 'LEASE'
            ELSE 'PG'
        END AS purpose,
        CASE (listing_number - 1) % 4
            WHEN 0 THEN (ARRAY['house', 'apartment-flat', 'villa', 'plot-land', 'builder-floor', 'farmhouse'])[((listing_number - 1) % 6) + 1]
            WHEN 1 THEN (ARRAY['house', 'apartment-flat', 'builder-floor', 'studio', 'farmhouse', 'pg'])[((listing_number - 1) % 6) + 1]
            WHEN 2 THEN (ARRAY['plot-land', 'house', 'apartment-flat', 'shop-showroom', 'office'])[((listing_number - 1) % 5) + 1]
            ELSE (ARRAY['pg', 'apartment-flat', 'house', 'studio'])[((listing_number - 1) % 4) + 1]
        END AS property_type_slug
    FROM generate_series(
        1,
        current_setting('app.demo_listing_count')::integer
    ) AS listing_number
)
SELECT
    ('ad000000-0000-4000-8000-' || lpad((1000 + rows.listing_number)::text, 12, '0'))::uuid,
    CASE WHEN rows.listing_number % 2 = 1
        THEN 'aa000000-0000-4000-8000-000000000001'::uuid
        ELSE 'aa000000-0000-4000-8000-000000000002'::uuid
    END,
    'demo-listing-' || lpad(rows.listing_number::text, 6, '0'),
    'Demo ' || lower(rows.purpose) || ' listing ' || lpad(rows.listing_number::text, 4, '0'),
    'Synthetic development listing for ' || property_type.name || ' in ' ||
        locality.slug || '. This record is seeded for public UI previews only.',
    rows.purpose::property_purpose,
    rows.property_type_slug,
    locality.slug,
    CASE rows.purpose
        WHEN 'SALE' THEN (3500000 + rows.listing_number * 125000)::bigint
        WHEN 'RENT' THEN (12000 + rows.listing_number * 500)::bigint
        WHEN 'LEASE' THEN (180000 + rows.listing_number * 10000)::bigint
        ELSE (7000 + rows.listing_number * 250)::bigint
    END,
    CASE rows.purpose
        WHEN 'SALE' THEN 'TOTAL'::price_type
        WHEN 'RENT' THEN 'MONTHLY'::price_type
        WHEN 'LEASE' THEN 'YEARLY'::price_type
        ELSE 'PER_BED_MONTH'::price_type
    END,
    rows.listing_number % 2 = 0,
    (800 + rows.listing_number * 35)::numeric,
    CASE WHEN rows.property_type_slug = 'plot-land'
        THEN 'PLOT'::area_basis
        ELSE 'BUILT_UP'::area_basis
    END,
    CASE
        WHEN rows.property_type_slug IN ('house', 'apartment-flat', 'villa', 'builder-floor', 'studio', 'pg')
            THEN ((rows.listing_number - 1) % 4 + 1)::integer
        ELSE NULL
    END,
    CASE
        WHEN rows.property_type_slug IN ('house', 'apartment-flat', 'villa', 'builder-floor', 'studio', 'pg')
            THEN ((rows.listing_number - 1) % 3 + 1)::integer
        ELSE NULL
    END,
    CASE
        WHEN rows.property_type_slug IN ('house', 'apartment-flat', 'villa', 'builder-floor', 'studio')
            THEN CASE WHEN rows.listing_number % 2 = 0
                THEN 'SEMI_FURNISHED'::furnishing
                ELSE 'FURNISHED'::furnishing
            END
        ELSE 'NOT_APPLICABLE'::furnishing
    END,
    'PUBLISHED'::listing_status,
    CASE WHEN rows.listing_number % 2 = 1
        THEN 'OWNER'::listing_authority_type
        ELSE 'AUTHORIZED_DEALER'::listing_authority_type
    END,
    (rows.listing_number % 30)
FROM demo_listing_rows AS rows
JOIN property_types AS property_type
  ON property_type.slug = rows.property_type_slug
 AND property_type.is_active
JOIN property_type_purposes AS supported_purpose
  ON supported_purpose.property_type_id = property_type.id
 AND supported_purpose.purpose = rows.purpose::property_purpose
JOIN pathankot_localities AS locality
  ON locality.locality_index = (rows.listing_number - 1) % locality.locality_count;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM listings AS existing
        JOIN seed_demo_listings AS seeded
          ON seeded.id = existing.id OR seeded.slug = existing.slug
        WHERE existing.id <> seeded.id OR existing.slug <> seeded.slug
    ) THEN
        RAISE EXCEPTION 'Demo listing identifiers conflict with existing data; resolve the conflict before seeding';
    END IF;
END $$;

INSERT INTO listings (
    id, seller_user_id, title, slug, description, purpose,
    property_type_id, country_code, country_name, state_code,
    state_name, city_name, locality_id, price, price_type,
    negotiable, area_value, area_unit, area_basis, area_sqm_normalized,
    bedrooms, bathrooms, furnishing, status, published_at,
    expires_at, last_confirmed_available_at, created_at, updated_at
)
SELECT
    seeded.id,
    seeded.seller_user_id,
    seeded.title,
    seeded.slug,
    seeded.description,
    seeded.purpose,
    property_type.id,
    'IN', 'India', 'PB', 'Punjab', 'Pathankot',
    locality.id,
    seeded.price,
    seeded.price_type,
    seeded.negotiable,
    seeded.area_value,
    'SQFT'::area_unit,
    seeded.area_basis,
    (seeded.area_value * 0.092903)::numeric,
    seeded.bedrooms,
    seeded.bathrooms,
    seeded.furnishing,
    seeded.status,
    CASE WHEN seeded.status = 'PUBLISHED'
        THEN CURRENT_TIMESTAMP - seeded.published_age_days * INTERVAL '1 day'
    END,
    CASE WHEN seeded.status = 'PUBLISHED'
        THEN CURRENT_TIMESTAMP + INTERVAL '90 days'
    END,
    CASE WHEN seeded.status = 'PUBLISHED' THEN CURRENT_TIMESTAMP END,
    CURRENT_TIMESTAMP - seeded.published_age_days * INTERVAL '1 day',
    CURRENT_TIMESTAMP
FROM seed_demo_listings AS seeded
JOIN property_types AS property_type
  ON property_type.slug = seeded.property_type_slug
JOIN localities AS locality
  ON locality.country_code = 'IN' AND locality.state_code = 'PB'
 AND locality.city_name = 'Pathankot' AND locality.slug = seeded.locality_slug
ON CONFLICT (id) DO UPDATE SET
    seller_user_id = EXCLUDED.seller_user_id,
    title = EXCLUDED.title,
    slug = EXCLUDED.slug,
    description = EXCLUDED.description,
    purpose = EXCLUDED.purpose,
    property_type_id = EXCLUDED.property_type_id,
    country_code = EXCLUDED.country_code,
    country_name = EXCLUDED.country_name,
    state_code = EXCLUDED.state_code,
    state_name = EXCLUDED.state_name,
    city_name = EXCLUDED.city_name,
    locality_id = EXCLUDED.locality_id,
    price = EXCLUDED.price,
    price_type = EXCLUDED.price_type,
    negotiable = EXCLUDED.negotiable,
    area_value = EXCLUDED.area_value,
    area_unit = EXCLUDED.area_unit,
    area_basis = EXCLUDED.area_basis,
    area_sqm_normalized = EXCLUDED.area_sqm_normalized,
    bedrooms = EXCLUDED.bedrooms,
    bathrooms = EXCLUDED.bathrooms,
    furnishing = EXCLUDED.furnishing,
    status = EXCLUDED.status,
    published_at = EXCLUDED.published_at,
    expires_at = EXCLUDED.expires_at,
    last_confirmed_available_at = EXCLUDED.last_confirmed_available_at,
    deleted_at = NULL,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO property_details (
    listing_id, availability_date, maintenance_included, brokerage_disclosure,
    facing, floor_number, total_floors, construction_year, possession_status,
    parking, gated_community, additional_attributes
)
SELECT
    seeded.id,
    CURRENT_DATE + INTERVAL '15 days',
    seeded.purpose IN ('RENT', 'PG'),
    CASE WHEN seeded.authority_type = 'AUTHORIZED_DEALER'
        THEN 'AMOUNT'::brokerage_disclosure
        ELSE 'NONE'::brokerage_disclosure
    END,
    'EAST'::facing_direction,
    CASE WHEN seeded.property_type_slug IN ('apartment-flat', 'builder-floor', 'studio', 'office') THEN 2 END,
    CASE WHEN seeded.property_type_slug IN ('apartment-flat', 'builder-floor', 'studio', 'office') THEN 6 END,
    2019,
    'READY_TO_MOVE'::possession_status,
    true,
    seeded.property_type_slug IN ('apartment-flat', 'villa'),
    '{}'::jsonb
FROM seed_demo_listings AS seeded
ON CONFLICT (listing_id) DO UPDATE SET
    availability_date = EXCLUDED.availability_date,
    maintenance_included = EXCLUDED.maintenance_included,
    brokerage_disclosure = EXCLUDED.brokerage_disclosure,
    possession_status = EXCLUDED.possession_status;

-- Approved authority for every seeded listing. Publication requires an approved,
-- unexpired authority row for the submitting seller, so drafts can be submitted
-- and published listings can be edited and resubmitted without a blocked gate.
INSERT INTO listing_authorizations (
    id, listing_id, submitter_user_id, authority_type, status,
    reviewed_at, expires_at, owner_confirmation_at, consent_at,
    consent_notice_version, created_at, updated_at
)
SELECT
    md5('demo-listing-authority:' || seeded.id::text)::uuid,
    seeded.id,
    seeded.seller_user_id,
    seeded.authority_type,
    'APPROVED'::listing_authorization_status,
    CURRENT_TIMESTAMP,
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    'listing-authority-consent-v1',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM seed_demo_listings AS seeded
ON CONFLICT (id) DO UPDATE SET
    listing_id = EXCLUDED.listing_id,
    submitter_user_id = EXCLUDED.submitter_user_id,
    authority_type = EXCLUDED.authority_type,
    status = 'APPROVED',
    reviewed_at = CURRENT_TIMESTAMP,
    rejection_reason = NULL,
    expires_at = NULL,
    updated_at = CURRENT_TIMESTAMP;

-- Customer-side activity against the two published seller listings, so the
-- saved items, enquiry and viewing-request pages have real data on both sides.
INSERT INTO saved_listings (user_id, listing_id, created_at)
SELECT 'aa000000-0000-4000-8000-000000000004', id, CURRENT_TIMESTAMP - INTERVAL '2 days'
FROM seed_demo_listings
WHERE slug IN ('demo-owner-published', 'demo-dealer-published')
ON CONFLICT (user_id, listing_id) DO NOTHING;

INSERT INTO saved_searches (id, user_id, criteria, alert_frequency, created_at, updated_at)
VALUES (
    'bb000000-0000-4000-8000-000000000001',
    'aa000000-0000-4000-8000-000000000004',
    '{"purpose":"SALE","cityName":"Pathankot","stateCode":"PB","countryCode":"IN"}'::jsonb,
    'WEEKLY'::alert_frequency,
    CURRENT_TIMESTAMP - INTERVAL '5 days',
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO enquiries (
    id, listing_id, seller_user_id, customer_user_id, customer_name, customer_phone,
    customer_email, message, consent, consent_at, consent_notice_version,
    marketing_opt_in, contact_revealed_at, seller_response_status, source,
    created_at, updated_at
)
SELECT
    CASE seeded.slug
        WHEN 'demo-owner-published' THEN 'bc000000-0000-4000-8000-000000000001'::uuid
        ELSE 'bc000000-0000-4000-8000-000000000002'::uuid
    END,
    seeded.id,
    seeded.seller_user_id,
    'aa000000-0000-4000-8000-000000000004',
    'Demo Customer',
    '+919876543204',
    'demo-customer@example.test',
    'Synthetic enquiry seeded for seller lead testing.',
    true,
    CURRENT_TIMESTAMP - INTERVAL '2 days',
    'listing-contact-consent-v1',
    false,
    CURRENT_TIMESTAMP - INTERVAL '2 days',
    'NEW'::enquiry_response_status,
    'demo-seed',
    CURRENT_TIMESTAMP - INTERVAL '2 days',
    CURRENT_TIMESTAMP
FROM seed_demo_listings AS seeded
WHERE seeded.slug IN ('demo-owner-published', 'demo-dealer-published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO viewing_requests (
    id, listing_id, customer_user_id, seller_user_id, requested_time_windows,
    status, created_at, updated_at
)
SELECT
    CASE seeded.slug
        WHEN 'demo-owner-published' THEN 'bd000000-0000-4000-8000-000000000001'::uuid
        ELSE 'bd000000-0000-4000-8000-000000000002'::uuid
    END,
    seeded.id,
    'aa000000-0000-4000-8000-000000000004',
    seeded.seller_user_id,
    jsonb_build_array(
        jsonb_build_object(
            'startAt', to_char(CURRENT_TIMESTAMP + INTERVAL '2 days', 'YYYY-MM-DD"T"HH24:MI:SSOF'),
            'endAt', to_char(CURRENT_TIMESTAMP + INTERVAL '2 days 1 hour', 'YYYY-MM-DD"T"HH24:MI:SSOF')
        )
    ),
    CASE seeded.slug
        WHEN 'demo-owner-published' THEN 'REQUESTED'::viewing_request_status
        ELSE 'CONFIRMED'::viewing_request_status
    END,
    CURRENT_TIMESTAMP - INTERVAL '1 day',
    CURRENT_TIMESTAMP
FROM seed_demo_listings AS seeded
WHERE seeded.slug IN ('demo-owner-published', 'demo-dealer-published')
ON CONFLICT (id) DO UPDATE SET
    requested_time_windows = EXCLUDED.requested_time_windows;

CREATE TEMP TABLE seed_demo_services (
    id uuid PRIMARY KEY,
    category_slug text NOT NULL,
    locality_slug text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    price_type service_price_type NOT NULL,
    starting_price bigint
) ON COMMIT DROP;

INSERT INTO seed_demo_services (
    id, category_slug, locality_slug, title, description, price_type, starting_price
) VALUES
    ('ac000000-0000-4000-8000-000000000001', 'plumber', 'model-town',
     'Demo tap and pipe repair', 'Synthetic plumbing repair service for development testing.',
     'STARTING_AT', 399),
    ('ac000000-0000-4000-8000-000000000002', 'electrician', 'dalhousie-road',
     'Demo wiring inspection', 'Synthetic electrical inspection service for development testing.',
     'STARTING_AT', 499),
    ('ac000000-0000-4000-8000-000000000003', 'ac-installation-repair', 'dhangu-road',
     'Demo split AC service', 'Synthetic air-conditioner service visit for development testing.',
     'FIXED', 699),
    ('ac000000-0000-4000-8000-000000000004', 'painter', 'jalandhar-bypass',
     'Demo interior painting', 'Synthetic interior painting quote service for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000005', 'home-cleaning', 'gandhi-chowk',
     'Demo deep cleaning', 'Synthetic home deep-cleaning service for development testing.',
     'STARTING_AT', 1299),
    ('ac000000-0000-4000-8000-000000000006', 'movers-packers', 'jammu-road',
     'Demo local shifting', 'Synthetic local shifting service for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000007', 'pest-control', 'saili-road',
     'Demo pest treatment', 'Synthetic pest-control treatment for development testing.',
     'STARTING_AT', 899),
    ('ac000000-0000-4000-8000-000000000008', 'carpenter', 'indira-colony',
     'Demo furniture repair', 'Synthetic carpentry repair service for development testing.',
     'STARTING_AT', 549),
    ('ac000000-0000-4000-8000-000000000009', 'architect', 'model-town',
     'Demo layout consultation', 'Synthetic architectural consultation for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000010', 'interior-designer', 'dalhousie-road',
     'Demo interior planning', 'Synthetic interior design planning service for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000011', 'mason', 'dhangu-road',
     'Demo brickwork repair', 'Synthetic masonry repair service for development testing.',
     'STARTING_AT', 749),
    ('ac000000-0000-4000-8000-000000000012', 'construction-contractor', 'jalandhar-bypass',
     'Demo construction estimate', 'Synthetic construction estimate service for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000013', 'flooring-tiling', 'gandhi-chowk',
     'Demo tile fitting', 'Synthetic tile fitting service for development testing.',
     'STARTING_AT', 999),
    ('ac000000-0000-4000-8000-000000000014', 'solar-installation-repair', 'jammu-road',
     'Demo rooftop solar check', 'Synthetic rooftop solar inspection for development testing.',
     'STARTING_AT', 1499),
    ('ac000000-0000-4000-8000-000000000015', 'waterproofing', 'saili-road',
     'Demo terrace waterproofing', 'Synthetic terrace waterproofing service for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000016', 'appliance-installation-repair', 'indira-colony',
     'Demo appliance fitting', 'Synthetic appliance installation service for development testing.',
     'STARTING_AT', 449),
    ('ac000000-0000-4000-8000-000000000017', 'cctv-installation-repair', 'model-town',
     'Demo camera setup', 'Synthetic CCTV installation service for development testing.',
     'STARTING_AT', 1199),
    ('ac000000-0000-4000-8000-000000000018', 'bathroom-renovation', 'dalhousie-road',
     'Demo bathroom upgrade', 'Synthetic bathroom renovation quote for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000019', 'kitchen-renovation', 'dhangu-road',
     'Demo kitchen upgrade', 'Synthetic kitchen renovation quote for development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000020', 'borewell-water-pump', 'jalandhar-bypass',
     'Demo pump servicing', 'Synthetic water pump servicing for development testing.',
     'STARTING_AT', 799),
    ('ac000000-0000-4000-8000-000000000021', 'gardening-landscaping', 'gandhi-chowk',
     'Demo garden upkeep', 'Synthetic gardening upkeep service for development testing.',
     'STARTING_AT', 599),
    ('ac000000-0000-4000-8000-000000000022', 'inverter-ups', 'jammu-road',
     'Demo inverter check', 'Synthetic inverter inspection service for development testing.',
     'STARTING_AT', 349),
    ('ac000000-0000-4000-8000-000000000023', 'locksmith', 'saili-road',
     'Demo door lock fitting', 'Synthetic door lock replacement and fitting service for development testing.',
     'STARTING_AT', 299),
    ('ac000000-0000-4000-8000-000000000024', 'property-surveyor', 'indira-colony',
     'Demo property measurement', 'Synthetic property measurement consultation; not a legal survey or certification.',
     'FIXED', 1999);

INSERT INTO services (
    id, provider_user_id, category_id, title, description,
    price_type, starting_price, service_area, status,
    created_at, updated_at, deleted_at
)
SELECT
    seeded.id,
    provider.id,
    category.id,
    seeded.title,
    seeded.description,
    seeded.price_type,
    seeded.starting_price,
    jsonb_build_object(
        'localityIds',
        jsonb_build_array(locality.id::text)
    ),
    'PUBLISHED'::service_status,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    NULL
FROM seed_demo_services AS seeded
JOIN users AS provider ON provider.email = 'demo-provider@example.test'
JOIN service_categories AS category ON category.slug = seeded.category_slug
JOIN localities AS locality
  ON locality.slug = seeded.locality_slug
 AND locality.country_code = 'IN'
 AND locality.state_code = 'PB'
 AND locality.city_name = 'Pathankot'
ON CONFLICT (id) DO UPDATE SET
    provider_user_id = EXCLUDED.provider_user_id,
    category_id = EXCLUDED.category_id,
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    price_type = EXCLUDED.price_type,
    starting_price = EXCLUDED.starting_price,
    service_area = EXCLUDED.service_area,
    status = 'PUBLISHED',
    deleted_at = NULL,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO service_enquiries (
    id, service_id, provider_user_id, customer_user_id, message,
    consent, consent_at, consent_notice_version, created_at
)
VALUES (
    'be000000-0000-4000-8000-000000000001',
    'ac000000-0000-4000-8000-000000000001',
    'aa000000-0000-4000-8000-000000000005',
    'aa000000-0000-4000-8000-000000000004',
    'Synthetic service enquiry seeded for provider inbox testing.',
    true,
    CURRENT_TIMESTAMP - INTERVAL '2 days',
    'service-contact-consent-v1',
    CURRENT_TIMESTAMP - INTERVAL '2 days'
)
ON CONFLICT (id) DO NOTHING;

-- Approved reviews so public seller and provider profiles show real ratings.
INSERT INTO reviews (
    id, reviewer_user_id, reviewed_user_id, context_type, context_id,
    listing_id, service_id, rating, review, status, created_at, updated_at
)
SELECT
    'bf000000-0000-4000-8000-000000000001',
    'aa000000-0000-4000-8000-000000000004',
    seeded.seller_user_id,
    'LISTING'::review_context_type,
    seeded.id,
    seeded.id,
    NULL,
    5,
    'Synthetic review seeded for seller profile testing.',
    'APPROVED'::review_status,
    CURRENT_TIMESTAMP - INTERVAL '1 day',
    CURRENT_TIMESTAMP
FROM seed_demo_listings AS seeded
WHERE seeded.slug = 'demo-owner-published'
ON CONFLICT (id) DO NOTHING;

INSERT INTO reviews (
    id, reviewer_user_id, reviewed_user_id, context_type, context_id,
    listing_id, service_id, rating, review, status, created_at, updated_at
)
VALUES (
    'bf000000-0000-4000-8000-000000000002',
    'aa000000-0000-4000-8000-000000000004',
    'aa000000-0000-4000-8000-000000000005',
    'SERVICE'::review_context_type,
    'ac000000-0000-4000-8000-000000000001',
    NULL,
    'ac000000-0000-4000-8000-000000000001',
    4,
    'Synthetic review seeded for provider profile testing.',
    'APPROVED'::review_status,
    CURRENT_TIMESTAMP - INTERVAL '1 day',
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

-- Reserved synthetic goods and enquiries are inserted once so seller actions survive reseeding.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM goods_listings
        WHERE (id = 'ae000000-0000-4000-8000-000000000001'::uuid
               AND seller_user_id <> 'aa000000-0000-4000-8000-000000000001'::uuid)
           OR (id = 'ae000000-0000-4000-8000-000000000002'::uuid
               AND seller_user_id <> 'aa000000-0000-4000-8000-000000000002'::uuid)
    ) OR EXISTS (
        SELECT 1 FROM goods_enquiries
        WHERE (id = 'af000000-0000-4000-8000-000000000001'::uuid
               AND (goods_listing_id <> 'ae000000-0000-4000-8000-000000000001'::uuid
                    OR seller_user_id <> 'aa000000-0000-4000-8000-000000000001'::uuid))
           OR (id = 'af000000-0000-4000-8000-000000000002'::uuid
               AND (goods_listing_id <> 'ae000000-0000-4000-8000-000000000002'::uuid
                    OR seller_user_id <> 'aa000000-0000-4000-8000-000000000002'::uuid))
    ) THEN
        RAISE EXCEPTION 'Demo goods identifiers conflict with existing data; resolve the conflict before seeding';
    END IF;
END $$;

INSERT INTO goods_listings (
    id, seller_user_id, title, description, condition, category_details, offer,
    country_code, country_name, state_code, state_name, city_name, status, expires_at, created_at, updated_at
) VALUES
    ('ae000000-0000-4000-8000-000000000001', 'aa000000-0000-4000-8000-000000000001',
     'Demo household table for sale', 'Synthetic table listing for local goods contact testing only.',
     'Used', '{"category":"FURNITURE","schemaVersion":1,"attributes":{"dimensions":"120 x 60 cm"}}'::jsonb,
     '{"type":"SALE","askingPriceInr":"2500"}'::jsonb,
     'IN', 'India', 'PB', 'Punjab', 'Pathankot', 'PUBLISHED', CURRENT_TIMESTAMP + INTERVAL '90 days', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('ae000000-0000-4000-8000-000000000002', 'aa000000-0000-4000-8000-000000000002',
     'Demo tools for rent', 'Synthetic tools listing for local goods contact testing only.',
     'Used', '{"category":"TOOLS","schemaVersion":1,"attributes":{"workingCondition":"Working"}}'::jsonb,
     '{"type":"RENT","priceInr":"500","period":"DAY","depositInr":"1000"}'::jsonb,
     'IN', 'India', 'PB', 'Punjab', 'Pathankot', 'PUBLISHED', CURRENT_TIMESTAMP + INTERVAL '90 days', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

CREATE TEMP TABLE seed_additional_goods ON COMMIT DROP AS
WITH templates (category_index, item_name, category, attributes, sale_price, rental_price) AS (
    VALUES
        (1, 'compact car', 'CARS',
         '{"make":"Demo Motors","model":"City","powerType":"Petrol"}'::jsonb, 275000, 1800),
        (2, 'city scooter', 'MOTORCYCLES_SCOOTERS',
         '{"make":"Demo Mobility","model":"Urban","powerType":"Electric"}'::jsonb, 45000, 350),
        (3, 'farm tractor', 'TRACTORS',
         '{"make":"Demo Agri","model":"Field","powerType":"Diesel"}'::jsonb, 450000, 2500),
        (4, 'study desk', 'FURNITURE',
         '{"brand":"Demo Home","dimensions":"120 x 60 x 75 cm"}'::jsonb, 3500, 150),
        (5, 'washing machine', 'APPLIANCES',
         '{"brand":"Demo Appliances","workingCondition":"Working - synthetic example"}'::jsonb, 10000, 300),
        (6, 'portable projector', 'ELECTRONICS',
         '{"brand":"Demo Electronics","workingCondition":"Working - synthetic example"}'::jsonb, 12000, 500),
        (7, 'drill kit', 'TOOLS',
         '{"brand":"Demo Tools","workingCondition":"Working - synthetic example"}'::jsonb, 2500, 200)
)
SELECT
    ('ae000000-0000-4000-8000-' || lpad((100 + (category_index - 1) * 4 + variant)::text, 12, '0'))::uuid AS id,
    CASE WHEN variant % 2 = 1
        THEN 'aa000000-0000-4000-8000-000000000001'::uuid
        ELSE 'aa000000-0000-4000-8000-000000000002'::uuid END AS seller_user_id,
    format('Demo %s %s', item_name, variant) AS title,
    format('Synthetic %s for local search and detail-page testing. Not real inventory.', item_name) AS description,
    CASE WHEN variant % 2 = 1 THEN 'Used - demo item' ELSE 'Like new - demo item' END AS condition,
    jsonb_build_object(
        'category', category,
        'schemaVersion', 1,
        'attributes', attributes || CASE WHEN category IN ('CARS', 'MOTORCYCLES_SCOOTERS', 'TRACTORS')
            THEN jsonb_build_object('year', 2018 + variant, 'mileageKm', (variant - 1) * 12000)
            ELSE '{}'::jsonb END
    ) AS category_details,
    CASE WHEN variant <= 2
        THEN jsonb_build_object('type', 'SALE', 'askingPriceInr', (sale_price + (variant - 1) * 500)::text)
        ELSE jsonb_build_object(
            'type', 'RENT',
            'priceInr', (rental_price * CASE (category_index + variant) % 3 WHEN 0 THEN 1 WHEN 1 THEN 5 ELSE 15 END)::text,
            'period', CASE (category_index + variant) % 3 WHEN 0 THEN 'DAY' WHEN 1 THEN 'WEEK' ELSE 'MONTH' END,
            'depositInr', (rental_price * 2)::text
        ) END AS offer
FROM templates
CROSS JOIN generate_series(1, 4) AS variants(variant);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM goods_listings AS existing
        JOIN seed_additional_goods AS seeded ON seeded.id = existing.id
        WHERE existing.seller_user_id <> seeded.seller_user_id
    ) THEN
        RAISE EXCEPTION 'Additional demo goods identifiers conflict with existing data; resolve the conflict before seeding';
    END IF;
END $$;

INSERT INTO goods_listings (
    id, seller_user_id, title, description, condition, category_details, offer,
    country_code, country_name, state_code, state_name, city_name, status, expires_at, created_at, updated_at
)
SELECT
    id, seller_user_id, title, description, condition, category_details, offer,
    'IN', 'India', 'PB', 'Punjab', 'Pathankot', 'PUBLISHED',
    CURRENT_TIMESTAMP + INTERVAL '90 days', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_additional_goods
ON CONFLICT (id) DO NOTHING;

INSERT INTO goods_enquiries (
    id, goods_listing_id, seller_user_id, customer_user_id, customer_name, customer_phone,
    customer_email, message, consent, consent_at, consent_notice_version, marketing_opt_in,
    contact_revealed_at, seller_response_status, created_at, updated_at
) VALUES
    ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000001',
     'aa000000-0000-4000-8000-000000000001', 'aa000000-0000-4000-8000-000000000004',
     'Demo Customer', '+919876543204', 'demo-customer@example.test', 'Demo enquiry about the table.',
     true, CURRENT_TIMESTAMP - INTERVAL '3 days', 'goods-contact-consent-v1', false,
     CURRENT_TIMESTAMP - INTERVAL '3 days', 'NEW', CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP),
    ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000002',
     'aa000000-0000-4000-8000-000000000002', NULL,
     'Demo Guest', '+919876543299', NULL, 'Demo enquiry about renting the tools.',
     true, CURRENT_TIMESTAMP - INTERVAL '4 days', 'goods-contact-consent-v1', false,
     CURRENT_TIMESTAMP - INTERVAL '4 days', 'NEW', CURRENT_TIMESTAMP - INTERVAL '4 days', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

COMMIT;
