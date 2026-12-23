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

INSERT INTO service_categories (id, name, slug, is_active, created_at, updated_at) VALUES
    (gen_random_uuid(), 'AC installation and repair', 'ac-installation-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Appliance installation and repair', 'appliance-installation-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Architect', 'architect', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Bathroom renovation', 'bathroom-renovation', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Borewell and water pump', 'borewell-water-pump', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Carpenter', 'carpenter', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'CCTV installation and repair', 'cctv-installation-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Chimney and hob installation and repair', 'chimney-hob-installation-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Civil engineer', 'civil-engineer', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Construction contractor', 'construction-contractor', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Cook', 'cook', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Curtains and blinds', 'curtains-blinds', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Demolition', 'demolition', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Doors and windows', 'doors-windows', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Drainage and septic tank', 'drainage-septic-tank', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Electrician', 'electrician', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Fabrication and welding', 'fabrication-welding', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'False ceiling', 'false-ceiling', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Flooring and tiling', 'flooring-tiling', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Furniture assembly and repair', 'furniture-assembly-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Gardening and landscaping', 'gardening-landscaping', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Glass and aluminium work', 'glass-aluminium-work', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Home automation', 'home-automation', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Home cleaning', 'home-cleaning', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Home inspection', 'home-inspection', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Home security', 'home-security', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Household help', 'household-help', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Internet and network installation', 'internet-network-installation', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Interior designer', 'interior-designer', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Inverter and UPS', 'inverter-ups', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Kitchen renovation', 'kitchen-renovation', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Laundry and dry cleaning', 'laundry-dry-cleaning', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Locksmith', 'locksmith', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Mason', 'mason', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Movers and packers', 'movers-packers', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Painter', 'painter', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Pest control', 'pest-control', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Plumber', 'plumber', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Property surveyor', 'property-surveyor', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Roofing', 'roofing', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Solar installation and repair', 'solar-installation-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Structural engineer', 'structural-engineer', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Upholstery cleaning and repair', 'upholstery-cleaning-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Water purifier installation and repair', 'water-purifier-installation-repair', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Water tank cleaning', 'water-tank-cleaning', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Waterproofing', 'waterproofing', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    is_active = true,
    updated_at = CURRENT_TIMESTAMP;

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