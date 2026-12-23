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

INSERT INTO users (
    id, email, status, email_verified_at, created_at, updated_at
)
SELECT
    gen_random_uuid(),
    'demo-seller-' || lpad(seller_number::text, 3, '0') || '@example.test',
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM generate_series(
    1,
    ceil(current_setting('app.demo_listing_count')::numeric / 3)::integer
) AS seller_number
ON CONFLICT (email) DO UPDATE SET
    status = 'ACTIVE',
    email_verified_at = COALESCE(users.email_verified_at, CURRENT_TIMESTAMP),
    deleted_at = NULL,
    updated_at = CURRENT_TIMESTAMP;

DELETE FROM user_roles AS existing_role
USING users AS demo_user
WHERE existing_role.user_id = demo_user.id
  AND demo_user.email IN (
      SELECT 'demo-seller-' || lpad(seller_number::text, 3, '0') || '@example.test'
      FROM generate_series(
          1, ceil(current_setting('app.demo_listing_count')::numeric / 3)::integer
      ) AS seller_number
  )
  AND existing_role.role IN ('OWNER', 'DEALER');

INSERT INTO user_roles (user_id, role)
SELECT
    demo_user.id,
    CASE
        WHEN seller_number % 4 = 0 THEN 'DEALER'::user_role
        ELSE 'OWNER'::user_role
    END
FROM generate_series(
    1,
    ceil(current_setting('app.demo_listing_count')::numeric / 3)::integer
) AS seller_number
JOIN users AS demo_user
  ON demo_user.email =
      'demo-seller-' || lpad(seller_number::text, 3, '0') || '@example.test'
ON CONFLICT (user_id, role) DO NOTHING;

WITH pathankot_localities AS (
    SELECT
        id,
        row_number() OVER (ORDER BY slug) - 1 AS locality_index,
        count(*) OVER () AS locality_count
    FROM localities
    WHERE country_code = 'IN'
      AND state_code = 'PB'
      AND city_name = 'Pathankot'
      AND is_active
)
INSERT INTO user_profiles (
    user_id, username, full_name, country_code, country_name,
    state_code, state_name, city_name, locality_id, business_name,
    business_type, preferred_language, created_at, updated_at
)
SELECT
    demo_user.id,
    'demo-seller-' || lpad(seller_number::text, 3, '0'),
    'Demo Seller ' || lpad(seller_number::text, 3, '0'),
    'IN',
    'India',
    'PB',
    'Punjab',
    'Pathankot',
    locality.id,
    CASE WHEN seller_number % 4 = 0
        THEN 'Demo Realty Group ' || lpad(seller_number::text, 3, '0')
        ELSE NULL
    END,
    CASE WHEN seller_number % 4 = 0 THEN 'REAL_ESTATE_AGENCY' ELSE NULL END,
    'EN',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM generate_series(
    1,
    ceil(current_setting('app.demo_listing_count')::numeric / 3)::integer
) AS seller_number
JOIN users AS demo_user
  ON demo_user.email =
      'demo-seller-' || lpad(seller_number::text, 3, '0') || '@example.test'
JOIN pathankot_localities AS locality
  ON locality.locality_index =
      (seller_number - 1) % locality.locality_count
ON CONFLICT (user_id) DO UPDATE SET
    username = EXCLUDED.username,
    full_name = EXCLUDED.full_name,
    country_code = EXCLUDED.country_code,
    country_name = EXCLUDED.country_name,
    state_code = EXCLUDED.state_code,
    state_name = EXCLUDED.state_name,
    city_name = EXCLUDED.city_name,
    locality_id = EXCLUDED.locality_id,
    business_name = EXCLUDED.business_name,
    business_type = EXCLUDED.business_type,
    preferred_language = EXCLUDED.preferred_language,
    updated_at = CURRENT_TIMESTAMP;

WITH pathankot_localities AS (
    SELECT
        id,
        name,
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
        ceil(listing_number::numeric / 3)::integer AS seller_number,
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
),
resolved_demo_rows AS (
    SELECT
        demo_listing_rows.*,
        demo_user.id AS seller_user_id,
        property_type.id AS property_type_id,
        locality.id AS locality_id,
        locality.name AS locality_name,
        property_type.name AS property_type_name
    FROM demo_listing_rows
    JOIN users AS demo_user
      ON demo_user.email =
          'demo-seller-' || lpad(demo_listing_rows.seller_number::text, 3, '0') || '@example.test'
    JOIN property_types AS property_type
      ON property_type.slug = demo_listing_rows.property_type_slug
     AND property_type.is_active
    JOIN property_type_purposes AS supported_purpose
      ON supported_purpose.property_type_id = property_type.id
     AND supported_purpose.purpose = demo_listing_rows.purpose::property_purpose
    JOIN pathankot_localities AS locality
      ON locality.locality_index =
          (demo_listing_rows.listing_number - 1) % locality.locality_count
)
INSERT INTO listings (
    id, seller_user_id, title, slug, description, purpose,
    property_type_id, country_code, country_name, state_code,
    state_name, city_name, locality_id, price, price_type,
    negotiable, area_value, area_unit, area_basis, area_sqm_normalized,
    bedrooms, bathrooms, furnishing, status, published_at,
    expires_at, last_confirmed_available_at, created_at, updated_at
)
SELECT
    gen_random_uuid(),
    seller_user_id,
    'Demo ' || lower(purpose) || ' listing ' || lpad(listing_number::text, 4, '0'),
    'demo-listing-' || lpad(listing_number::text, 6, '0'),
    'Synthetic development listing for ' || property_type_name || ' in ' ||
        locality_name || '. This record is seeded for public UI previews only.',
    purpose::property_purpose,
    property_type_id,
    'IN',
    'India',
    'PB',
    'Punjab',
    'Pathankot',
    locality_id,
    CASE purpose
        WHEN 'SALE' THEN (3500000 + listing_number * 125000)::bigint
        WHEN 'RENT' THEN (12000 + listing_number * 500)::bigint
        WHEN 'LEASE' THEN (180000 + listing_number * 10000)::bigint
        ELSE (7000 + listing_number * 250)::bigint
    END,
    CASE purpose
        WHEN 'SALE' THEN 'TOTAL'::price_type
        WHEN 'RENT' THEN 'MONTHLY'::price_type
        WHEN 'LEASE' THEN 'YEARLY'::price_type
        ELSE 'PER_BED_MONTH'::price_type
    END,
    listing_number % 2 = 0,
    (800 + listing_number * 35)::numeric,
    'SQFT'::area_unit,
    CASE WHEN property_type_slug = 'plot-land'
        THEN 'PLOT'::area_basis
        ELSE 'BUILT_UP'::area_basis
    END,
    ((800 + listing_number * 35) * 0.092903)::numeric,
    CASE
        WHEN property_type_slug IN ('house', 'apartment-flat', 'villa', 'builder-floor', 'studio', 'pg')
            THEN ((listing_number - 1) % 4 + 1)::integer
        ELSE NULL
    END,
    CASE
        WHEN property_type_slug IN ('house', 'apartment-flat', 'villa', 'builder-floor', 'studio', 'pg')
            THEN ((listing_number - 1) % 3 + 1)::integer
        ELSE NULL
    END,
    CASE
        WHEN property_type_slug IN ('house', 'apartment-flat', 'villa', 'builder-floor', 'studio')
            THEN CASE WHEN listing_number % 2 = 0
                THEN 'SEMI_FURNISHED'::furnishing
                ELSE 'FURNISHED'::furnishing
            END
        ELSE 'NOT_APPLICABLE'::furnishing
    END,
    'PUBLISHED'::listing_status,
    CURRENT_TIMESTAMP - (listing_number % 30) * INTERVAL '1 day',
    CURRENT_TIMESTAMP + INTERVAL '90 days',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP - (listing_number % 30) * INTERVAL '1 day',
    CURRENT_TIMESTAMP
FROM resolved_demo_rows
ON CONFLICT (slug) DO UPDATE SET
    seller_user_id = EXCLUDED.seller_user_id,
    title = EXCLUDED.title,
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
    status = 'PUBLISHED',
    published_at = EXCLUDED.published_at,
    expires_at = EXCLUDED.expires_at,
    last_confirmed_available_at = EXCLUDED.last_confirmed_available_at,
    deleted_at = NULL,
    updated_at = CURRENT_TIMESTAMP;

-- Dedicated accounts are separate from discovery-only listing sellers.
CREATE TEMP TABLE seed_login_accounts (
    id uuid PRIMARY KEY,
    email text NOT NULL,
    username text NOT NULL,
    full_name text NOT NULL,
    role user_role,
    phone text,
    identity_id uuid,
    business_id uuid
) ON COMMIT DROP;

INSERT INTO seed_login_accounts VALUES
    ('aa000000-0000-4000-8000-000000000001', 'demo-owner@example.test',
     'demo-login-owner', 'Demo Verified Owner', 'OWNER', '+12025550101',
     'ab000000-0000-4000-8000-000000000001', NULL),
    ('aa000000-0000-4000-8000-000000000002', 'demo-dealer@example.test',
     'demo-login-dealer', 'Demo Verified Dealer', 'DEALER', '+12025550102',
     'ab000000-0000-4000-8000-000000000002',
     'ab000000-0000-4000-8000-000000000003'),
    ('aa000000-0000-4000-8000-000000000003', 'demo-unverified-owner@example.test',
     'demo-login-unverified-owner', 'Demo Unverified Owner', 'OWNER', NULL, NULL, NULL),
    ('aa000000-0000-4000-8000-000000000004', 'demo-customer@example.test',
     'demo-login-customer', 'Demo Customer', NULL, NULL, NULL, NULL),
    ('aa000000-0000-4000-8000-000000000005', 'demo-provider@example.test',
     'demo-login-provider', 'Demo Verified Service Provider', 'SERVICE_PROVIDER', '+12025550105',
     'ab000000-0000-4000-8000-000000000005', NULL),
    ('aa000000-0000-4000-8000-000000000006', 'demo-unverified-provider@example.test',
     'demo-login-unverified-provider', 'Demo Unverified Service Provider', 'SERVICE_PROVIDER', NULL, NULL, NULL);

INSERT INTO seed_login_accounts
SELECT id, email, 'demo-seller-033', 'Demo Seller 033', 'OWNER'::user_role, '+12025550133', NULL, NULL
FROM users WHERE email = 'demo-seller-033@example.test';

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM users u JOIN seed_login_accounts s
          ON u.id = s.id OR u.email = s.email OR (s.phone IS NOT NULL AND u.phone = s.phone)
        WHERE u.id <> s.id OR u.email IS DISTINCT FROM s.email
    ) OR EXISTS (
        SELECT 1 FROM user_roles r JOIN seed_login_accounts s ON s.id = r.user_id
        WHERE r.role = 'ADMIN'
    ) OR EXISTS (
        SELECT 1 FROM user_verifications v JOIN seed_login_accounts s
          ON v.id = s.identity_id OR v.id = s.business_id
        WHERE v.user_id <> s.id
           OR (v.id = s.identity_id AND v.verification_type <> 'IDENTITY')
           OR (v.id = s.business_id AND v.verification_type <> 'DEALER_BUSINESS')
    ) THEN
        RAISE EXCEPTION 'Demo account identifiers conflict with existing data; resolve the conflict before seeding';
    END IF;
END $$;

INSERT INTO users (id, email, password_hash, status, email_verified_at, phone, phone_verified_at, created_at, updated_at)
SELECT id, email, current_setting('app.demo_password_hash'), 'ACTIVE', CURRENT_TIMESTAMP,
       phone, CASE WHEN phone IS NOT NULL THEN CURRENT_TIMESTAMP END, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts
ON CONFLICT (id) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    status = 'ACTIVE',
    email_verified_at = EXCLUDED.email_verified_at,
    phone = EXCLUDED.phone,
    phone_verified_at = EXCLUDED.phone_verified_at,
    deleted_at = NULL,
    session_version = users.session_version + 1,
    updated_at = CURRENT_TIMESTAMP;

UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP
WHERE user_id IN (SELECT id FROM seed_login_accounts) AND revoked_at IS NULL;

INSERT INTO user_roles (user_id, role)
SELECT id, role FROM seed_login_accounts WHERE role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO user_profiles (
    user_id, username, full_name, country_code, country_name, state_code, state_name,
    city_name, business_name, business_type, preferred_language, created_at, updated_at
)
SELECT id, username, full_name, 'IN', 'India', 'PB', 'Punjab', 'Pathankot',
       CASE
           WHEN role = 'DEALER' THEN 'Demo Realty'
           WHEN role = 'SERVICE_PROVIDER' THEN 'Demo Pathankot Services'
       END,
       CASE
           WHEN role = 'DEALER' THEN 'REAL_ESTATE_AGENCY'
           WHEN role = 'SERVICE_PROVIDER' THEN 'SERVICE_BUSINESS'
       END,
       'EN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts
ON CONFLICT (user_id) DO UPDATE SET
    username = EXCLUDED.username, full_name = EXCLUDED.full_name,
    country_code = EXCLUDED.country_code, country_name = EXCLUDED.country_name,
    state_code = EXCLUDED.state_code, state_name = EXCLUDED.state_name,
    city_name = EXCLUDED.city_name, business_name = EXCLUDED.business_name,
    business_type = EXCLUDED.business_type, updated_at = CURRENT_TIMESTAMP;

INSERT INTO user_verifications (
    id, user_id, verification_type, status, submitted_at, reviewed_at, created_at, updated_at
)
SELECT identity_id, id, 'IDENTITY'::verification_type, 'VERIFIED'::verification_status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts WHERE identity_id IS NOT NULL
UNION ALL
SELECT business_id, id, 'DEALER_BUSINESS'::verification_type, 'VERIFIED'::verification_status, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_login_accounts WHERE business_id IS NOT NULL
ON CONFLICT (id) DO UPDATE SET
    status = 'VERIFIED', reviewed_at = CURRENT_TIMESTAMP, expires_at = NULL, updated_at = CURRENT_TIMESTAMP;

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
     'Plumbing repairs in Model Town', 'Demo plumbing repair, leak detection and fitting service for homes in and around Model Town.',
     'STARTING_AT', 499),
    ('ac000000-0000-4000-8000-000000000002', 'electrician', 'dalhousie-road',
     'Electrical repairs on Dalhousie Road', 'Demo switch, wiring, fan and electrical fault repair service.',
     'STARTING_AT', 399),
    ('ac000000-0000-4000-8000-000000000003', 'ac-installation-repair', 'dhangu-road',
     'AC service and repair', 'Demo inspection, gas check, cleaning and repair service for split and window air conditioners.',
     'STARTING_AT', 699),
    ('ac000000-0000-4000-8000-000000000004', 'painter', 'jalandhar-bypass',
     'Interior painting service', 'Demo interior wall painting, touch-ups and surface preparation for homes and offices.',
     'FIXED', 2999),
    ('ac000000-0000-4000-8000-000000000005', 'home-cleaning', 'gandhi-chowk',
     'Complete home cleaning', 'Demo deep-cleaning service for rooms, kitchens and bathrooms in Pathankot.',
     'HOURLY', 499),
    ('ac000000-0000-4000-8000-000000000006', 'movers-packers', 'jammu-road',
     'Local movers and packers', 'Demo packing and local shifting service for household furniture and boxes.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000007', 'pest-control', 'saili-road',
     'Pest control treatment', 'Demo cockroach, ant and general pest treatment for homes and small offices.',
     'FIXED', 1499),
    ('ac000000-0000-4000-8000-000000000008', 'carpenter', 'indira-colony',
     'Furniture repair and carpentry', 'Demo furniture repair, door adjustment and custom fitting service.',
     'STARTING_AT', 599),
    ('ac000000-0000-4000-8000-000000000009', 'architect', 'model-town',
     'Demo home planning consultation', 'Synthetic architectural layout consultation for local development testing.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000010', 'interior-designer', 'dalhousie-road',
     'Demo room design consultation', 'Synthetic room layout, furniture placement and colour planning service.',
     'STARTING_AT', 1500),
    ('ac000000-0000-4000-8000-000000000011', 'mason', 'dhangu-road',
     'Demo masonry repairs', 'Synthetic brickwork and small wall repair service for development testing.',
     'DAILY', 900),
    ('ac000000-0000-4000-8000-000000000012', 'construction-contractor', 'jalandhar-bypass',
     'Demo renovation coordination', 'Synthetic construction planning and renovation coordination service.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000013', 'flooring-tiling', 'gandhi-chowk',
     'Demo floor and tile fitting', 'Synthetic tile replacement and floor fitting service for development testing.',
     'STARTING_AT', 2500),
    ('ac000000-0000-4000-8000-000000000014', 'solar-installation-repair', 'jammu-road',
     'Demo solar panel maintenance', 'Synthetic solar panel inspection, cleaning and maintenance service.',
     'STARTING_AT', 3500),
    ('ac000000-0000-4000-8000-000000000015', 'waterproofing', 'saili-road',
     'Demo terrace waterproofing', 'Synthetic terrace leak inspection and waterproofing service.',
     'FIXED', 4500),
    ('ac000000-0000-4000-8000-000000000016', 'appliance-installation-repair', 'indira-colony',
     'Demo washing machine repair', 'Synthetic household appliance inspection, installation and repair service.',
     'STARTING_AT', 450),
    ('ac000000-0000-4000-8000-000000000017', 'cctv-installation-repair', 'model-town',
     'Demo camera installation', 'Synthetic home camera installation and wiring setup service.',
     'FIXED', 2499),
    ('ac000000-0000-4000-8000-000000000018', 'bathroom-renovation', 'dalhousie-road',
     'Demo bathroom renovation', 'Synthetic bathroom layout, fixture replacement and renovation consultation.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000019', 'kitchen-renovation', 'dhangu-road',
     'Demo kitchen renovation', 'Synthetic kitchen storage planning and cabinet replacement consultation.',
     'QUOTE', NULL),
    ('ac000000-0000-4000-8000-000000000020', 'borewell-water-pump', 'jalandhar-bypass',
     'Demo water pump maintenance', 'Synthetic household water pump inspection and maintenance service.',
     'STARTING_AT', 799),
    ('ac000000-0000-4000-8000-000000000021', 'gardening-landscaping', 'gandhi-chowk',
     'Demo garden maintenance', 'Synthetic garden pruning, planting and routine maintenance service.',
     'HOURLY', 350),
    ('ac000000-0000-4000-8000-000000000022', 'inverter-ups', 'jammu-road',
     'Demo inverter inspection', 'Synthetic home inverter and backup-power inspection service.',
     'STARTING_AT', 399),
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
     'Demo Customer', '+12025550110', 'demo-customer@example.test', 'Demo enquiry about the table.',
     true, CURRENT_TIMESTAMP - INTERVAL '3 days', 'goods-contact-consent-v1', false,
     CURRENT_TIMESTAMP - INTERVAL '3 days', 'NEW', CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP),
    ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000002',
     'aa000000-0000-4000-8000-000000000002', NULL,
     'Demo Guest', '+12025550111', NULL, 'Demo enquiry about renting the tools.',
     true, CURRENT_TIMESTAMP - INTERVAL '4 days', 'goods-contact-consent-v1', false,
     CURRENT_TIMESTAMP - INTERVAL '4 days', 'NEW', CURRENT_TIMESTAMP - INTERVAL '4 days', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

COMMIT;
