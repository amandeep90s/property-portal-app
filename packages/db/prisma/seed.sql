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
) VALUES (
    gen_random_uuid(), 'IN', 'PB', 'Pathankot', 'Development Demo Locality', 'development-demo-locality',
    '[]'::jsonb, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (country_code, state_code, city_name, slug) DO UPDATE SET
    name = EXCLUDED.name,
    aliases = EXCLUDED.aliases,
    is_active = true,
    updated_at = CURRENT_TIMESTAMP;

COMMIT;
