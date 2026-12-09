BEGIN;

CREATE TEMP TABLE seed_property_types (
    name TEXT NOT NULL,
    slug TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    purposes TEXT[] NOT NULL
) ON COMMIT DROP;

INSERT INTO seed_property_types (name, slug, sort_order, purposes) VALUES
    ('Plot / land', 'plot-land', 10, ARRAY['SALE', 'LEASE']),
    ('House', 'house', 20, ARRAY['SALE', 'RENT', 'LEASE', 'PG']),
    ('Villa', 'villa', 30, ARRAY['SALE', 'RENT', 'LEASE']),
    ('Apartment / flat', 'apartment-flat', 40, ARRAY['SALE', 'RENT', 'LEASE', 'PG']),
    ('Builder floor', 'builder-floor', 50, ARRAY['SALE', 'RENT', 'LEASE', 'PG']),
    ('Studio', 'studio', 60, ARRAY['SALE', 'RENT', 'LEASE', 'PG']),
    ('Farmhouse', 'farmhouse', 70, ARRAY['SALE', 'RENT', 'LEASE']),
    ('Shop / showroom', 'shop-showroom', 80, ARRAY['SALE', 'RENT', 'LEASE']),
    ('Office', 'office', 90, ARRAY['SALE', 'RENT', 'LEASE']),
    ('Warehouse', 'warehouse', 100, ARRAY['SALE', 'RENT', 'LEASE']),
    ('Industrial', 'industrial', 110, ARRAY['SALE', 'RENT', 'LEASE']),
    ('PG accommodation', 'pg', 120, ARRAY['RENT', 'PG']),
    ('Other', 'other', 130, ARRAY['SALE', 'RENT', 'LEASE', 'PG']);

INSERT INTO property_types (id, name, slug, attributes_schema, sort_order, is_active, created_at, updated_at)
SELECT gen_random_uuid(), name, slug, '{}'::jsonb, sort_order, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM seed_property_types
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    attributes_schema = EXCLUDED.attributes_schema,
    sort_order = EXCLUDED.sort_order,
    is_active = true,
    updated_at = CURRENT_TIMESTAMP;

DELETE FROM property_type_purposes AS current_purpose
USING property_types AS property_type
WHERE current_purpose.property_type_id = property_type.id
  AND property_type.slug IN (SELECT slug FROM seed_property_types);

INSERT INTO property_type_purposes (property_type_id, purpose)
SELECT property_type.id, seed_purpose.purpose::property_purpose
FROM property_types AS property_type
JOIN seed_property_types AS seeded_type ON seeded_type.slug = property_type.slug
CROSS JOIN LATERAL unnest(seeded_type.purposes) AS seed_purpose(purpose);

INSERT INTO localities (
    id, country_code, state_code, city_name, name, slug, aliases,
    is_active, created_at, updated_at
) VALUES
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Abrol Nagar', 'abrol-nagar', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Badhani', 'badhani', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Balmiki Chowk', 'balmiki-chowk', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Bamial', 'bamial', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Bank Colony', 'bank-colony', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Bungal', 'bungal', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'College Road', 'college-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Dalhousie Road', 'dalhousie-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Defence Road', 'defence-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Dhaki Road', 'dhaki-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Dhangu Road', 'dhangu-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Dhar Kalan', 'dhar-kalan', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Gandhi Chowk', 'gandhi-chowk', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Gharota', 'gharota', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Gurdaspur Road', 'gurdaspur-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Indira Colony', 'indira-colony', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Jalandhar Bypass', 'jalandhar-bypass', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Jammu Road', 'jammu-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Jugial', 'jugial', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Jugial Road', 'jugial-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Madhopur', 'madhopur', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Mamun', 'mamun', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Mamun Cantt', 'mamun-cantt', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Mamun Chowk', 'mamun-chowk', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Manwal', 'manwal', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Mission Road', 'mission-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Model Town', 'model-town', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Narot Jaimal Singh', 'narot-jaimal-singh', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Narot Mehra', 'narot-mehra', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Patel Chowk', 'patel-chowk', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Railway Road', 'railway-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Saili Road', 'saili-road', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Sarna', 'sarna', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Shahpur Chowk', 'shahpur-chowk', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Shahpurkandi Township', 'shahpurkandi-township', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Shastri Nagar', 'shastri-nagar', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Simbal Chowk', 'simbal-chowk', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Sujanpur', 'sujanpur', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Sunder Nagar', 'sunder-nagar', '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (country_code, state_code, city_name, slug) DO UPDATE SET
    name = EXCLUDED.name,
    aliases = EXCLUDED.aliases,
    is_active = true,
    updated_at = CURRENT_TIMESTAMP;

COMMIT;
