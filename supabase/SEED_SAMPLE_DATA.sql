-- ============================================================================
-- SAMPLE NETWORK & MARKETPLACE DATA (AHMEDABAD, GUJARAT)
-- Note: Your SQL runner only allows ONE query at a time ("singular query").
-- Run each numbered QUERY block below one by one in Supabase SQL Editor.
-- ============================================================================

-- [QUERY 1] Create 7 sample users (auto-creates profiles & user_roles)
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_user_meta_data, created_at, updated_at
)
values
  ('11111111-1111-4111-8111-111111111101', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'imran.patel.owner@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Imran Patel","phone":"+91 98250 11001","requested_role":"owner"}'::jsonb, now(), now()),
  ('11111111-1111-4111-8111-111111111102', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mehul.shah.owner@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Mehul Shah","phone":"+91 98250 11002","requested_role":"owner"}'::jsonb, now(), now()),
  ('22222222-2222-4222-8222-222222222201', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'farhan.khan.broker@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Farhan Khan","phone":"+91 98980 22001","requested_role":"broker"}'::jsonb, now(), now()),
  ('22222222-2222-4222-8222-222222222202', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'chirag.desai.broker@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Chirag Desai","phone":"+91 98980 22002","requested_role":"broker"}'::jsonb, now(), now()),
  ('33333333-3333-4333-8333-333333333301', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'siddharth.mehta.cp@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Siddharth Mehta","phone":"+91 97250 33001","requested_role":"channel_partner"}'::jsonb, now(), now()),
  ('33333333-3333-4333-8333-333333333302', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rizwan.shaikh.cp@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Rizwan Shaikh","phone":"+91 97250 33002","requested_role":"channel_partner"}'::jsonb, now(), now()),
  ('44444444-4444-4444-8444-444444444401', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.joshi.buyer@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO5f7F6m8Y8xQ6f2N3m4K5L6M7N8O9P0Q', now(), '{"full_name":"Ananya Joshi","phone":"+91 99090 44001","requested_role":"buyer"}'::jsonb, now(), now())
on conflict (id) do nothing;

-- [QUERY 2] Update city & state on sample profiles
update public.profiles
set city = 'Ahmedabad', state = 'Gujarat', verification_status = 'verified'
where id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444401'
);

-- [QUERY 3] Approve 1 sample broker & 1 channel partner
update public.user_roles
set status = 'approved', approved_at = now()
where user_id in (
  '22222222-2222-4222-8222-222222222201',
  '33333333-3333-4333-8333-333333333301'
);

-- [QUERY 4] Insert Brokers details
insert into public.brokers (user_id, firm_name, rera_registration_no, operating_cities, specializations, experience_years, verification_status)
values
  ('22222222-2222-4222-8222-222222222201', 'Crescent Realty Advisory', 'AG/GJ/AHMEDABAD/00421', array['Ahmedabad', 'Gandhinagar'], array['Residential', 'Commercial'], 8, 'verified'),
  ('22222222-2222-4222-8222-222222222202', 'WestGate Property Consultants', 'AG/GJ/AHMEDABAD/00789', array['Ahmedabad', 'Sanand'], array['Plots', 'Warehouses'], 5, 'submitted')
on conflict (user_id) do nothing;

-- [QUERY 5] Insert Channel Partners details
insert into public.channel_partners (user_id, agency_name, rera_registration_no, operating_cities, verification_status)
values
  ('33333333-3333-4333-8333-333333333301', 'Apex Skyline Channel Partners', 'AG/GJ/AHMEDABAD/00912', array['Ahmedabad', 'Surat'], 'verified'),
  ('33333333-3333-4333-8333-333333333302', 'Sarkhej Horizon Associates', 'AG/GJ/AHMEDABAD/01045', array['Ahmedabad'], 'submitted')
on conflict (user_id) do nothing;

-- [QUERY 6] Insert 3 Sample Properties
insert into public.properties (
  id, category, intent, title, description, asking_price, is_negotiable,
  bedrooms, bathrooms, balconies, carpet_area_sqft, built_up_area_sqft, plot_area_sq_yd,
  furnishing, floor_number, total_floors, parking_spaces, age_of_property, availability,
  country, state, city, locality, approx_lat, approx_lng, status, is_verified, published_at, created_by, updated_by
)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'residential_apartment', 'sale',
    'Spacious 3BHK Apartment near Al-Asbab Society',
    'Well-ventilated 3BHK family apartment with spacious living area, 2 balconies, covered parking, lift access, and 24x7 gated security.',
    6800000, true, 3, 2, 2, 1420, 1680, null,
    'semi_furnished', 4, 7, 1, '2 Years', 'Ready to Move',
    'India', 'Gujarat', 'Ahmedabad', 'Juhapura', 22.99, 72.51, 'published', true, now(),
    '11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111101'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'commercial_office', 'rent',
    'Main Road Commercial Office & Showroom Floor',
    'Prime commercial floor ideal for corporate offices, clinics, or retail showrooms with dedicated parking and easy highway connectivity.',
    85000, true, null, 2, null, 2100, 2400, null,
    'semi_furnished', 1, 4, 3, '1 Year', 'Immediate',
    'India', 'Gujarat', 'Ahmedabad', 'Sarkhej', 22.98, 72.50, 'published', true, now(),
    '11111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111102'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'plot', 'sale',
    'Corner Residential Villa Plot (320 Sq. Yd.)',
    'East-facing corner plot inside a well-planned gated residential layout with wide internal roads and clear boundary demarcation.',
    13500000, true, null, null, null, null, null, 320,
    'unfurnished', null, null, 0, 'New', 'Ready for Possession',
    'India', 'Gujarat', 'Ahmedabad', 'Makarba', 23.00, 72.50, 'submitted', false, null,
    '11111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111102'
  )
on conflict (id) do nothing;

-- [QUERY 7] Insert Private Property Details
insert into public.property_private_details (
  property_id, owner_legal_name, owner_mobile, owner_email, relationship_to_property,
  ownership_authorization, full_address, google_maps_link, exact_lat, exact_lng, submitted_by
)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Imran Patel', '+91 98250 11001', 'imran.patel.owner@example.com', 'Owner', true, 'B-402, Sample Residency, Near 100ft Road, Juhapura, Ahmedabad', 'https://maps.google.com/?q=22.9935,72.5122', 22.9935, 72.5122, '11111111-1111-4111-8111-111111111101'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'Mehul Shah', '+91 98250 11002', 'mehul.shah.owner@example.com', 'Owner', true, '101, Horizon Trade Centre, Sarkhej Cross Road, Ahmedabad', 'https://maps.google.com/?q=22.9841,72.5015', 22.9841, 72.5015, '11111111-1111-4111-8111-111111111102'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'Mehul Shah', '+91 98250 11002', 'mehul.shah.owner@example.com', 'Owner', true, 'Plot 14, Green Avenue Layout, Makarba, Ahmedabad', 'https://maps.google.com/?q=23.0012,72.5044', 23.0012, 72.5044, '11111111-1111-4111-8111-111111111102')
on conflict (property_id) do nothing;

-- [QUERY 8] Insert Property Submissions
insert into public.property_submissions (property_id, submitted_by, status)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111101', 'published'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '11111111-1111-4111-8111-111111111102', 'published'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '11111111-1111-4111-8111-111111111102', 'submitted')
on conflict (property_id) do nothing;

-- [QUERY 9] Insert Sample Buyer Requirement
insert into public.buyer_requirements (
  id, user_id, preferred_city, preferred_locality, budget_min, budget_max,
  property_category, bedrooms, min_area_sqft, timeline, status
)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
  '44444444-4444-4444-8444-444444444401',
  'Ahmedabad', 'Juhapura', 5500000, 7500000,
  'residential_apartment', 3, 1300, 'Within 2 Months', 'submitted'
)
on conflict (id) do nothing;

-- [QUERY 10] Insert Sample Partnership Deal
insert into public.partnership_deals (
  id, title, deal_type, property_id, city, locality,
  estimated_deal_value, proposed_brokerage_notes, status, created_by
)
values (
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
  '3BHK Mandate Collaboration — Juhapura',
  'inventory_share',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  'Ahmedabad', 'Juhapura', 6800000,
  'Standard 2% total brokerage, 50/50 platform-partner split',
  'under_review',
  '22222222-2222-4222-8222-222222222201'
)
on conflict (id) do nothing;
