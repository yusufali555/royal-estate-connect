-- ============================================================================
-- SAMPLE NETWORK & MARKETPLACE DATA (AHMEDABAD, GUJARAT)
-- Run this once in Supabase SQL Editor (+ New Query) to populate:
--   • 2 Property Owners + 3 Ahmedabad Properties (2 published, 1 pending review)
--   • 2 Independent Brokers (with firm, RERA, cities, experience)
--   • 2 Channel Partners (with agency, RERA, cities)
--   • 1 Buyer + 1 Buyer Requirement + 1 Partnership Deal
-- Safe to re-run (idempotent via ON CONFLICT DO NOTHING).
-- ============================================================================

do $$
declare
  v_owner1 uuid := '11111111-1111-4111-8111-111111111101';
  v_owner2 uuid := '11111111-1111-4111-8111-111111111102';
  v_broker1 uuid := '22222222-2222-4222-8222-222222222201';
  v_broker2 uuid := '22222222-2222-4222-8222-222222222202';
  v_cp1 uuid := '33333333-3333-4333-8333-333333333301';
  v_cp2 uuid := '33333333-3333-4333-8333-333333333302';
  v_buyer1 uuid := '44444444-4444-4444-8444-444444444401';

  v_prop1 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_prop2 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  v_prop3 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  v_deal1 uuid := 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1';
begin
  -- 1. Create sample auth.users (trigger handle_new_user auto-creates profiles & user_roles)
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  values
    (v_owner1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'imran.patel.owner@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Imran Patel","phone":"+91 98250 11001","requested_role":"owner"}'::jsonb, now(), now()),
    (v_owner2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mehul.shah.owner@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Mehul Shah","phone":"+91 98250 11002","requested_role":"owner"}'::jsonb, now(), now()),
    (v_broker1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'farhan.khan.broker@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Farhan Khan","phone":"+91 98980 22001","requested_role":"broker"}'::jsonb, now(), now()),
    (v_broker2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'chirag.desai.broker@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Chirag Desai","phone":"+91 98980 22002","requested_role":"broker"}'::jsonb, now(), now()),
    (v_cp1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'siddharth.mehta.cp@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Siddharth Mehta","phone":"+91 97250 33001","requested_role":"channel_partner"}'::jsonb, now(), now()),
    (v_cp2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rizwan.shaikh.cp@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Rizwan Shaikh","phone":"+91 97250 33002","requested_role":"channel_partner"}'::jsonb, now(), now()),
    (v_buyer1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.joshi.buyer@example.com', crypt('SamplePass123!', gen_salt('bf')), now(), '{"full_name":"Ananya Joshi","phone":"+91 99090 44001","requested_role":"buyer"}'::jsonb, now(), now())
  on conflict (id) do nothing;

  -- 2. Enrich profiles with Ahmedabad, Gujarat city/state
  update public.profiles
  set city = 'Ahmedabad', state = 'Gujarat', verification_status = 'verified'
  where id in (v_owner1, v_owner2, v_broker1, v_broker2, v_cp1, v_cp2, v_buyer1);

  -- Approve sample broker1 & cp1 roles (keep broker2 & cp2 pending for verification testing)
  update public.user_roles set status = 'approved', approved_at = now()
  where user_id in (v_broker1, v_cp1);

  -- 3. Insert Brokers details
  insert into public.brokers (user_id, firm_name, rera_registration_no, operating_cities, specializations, experience_years, verification_status)
  values
    (v_broker1, 'Crescent Realty Advisory', 'AG/GJ/AHMEDABAD/00421', array['Ahmedabad', 'Gandhinagar'], array['Residential', 'Commercial'], 8, 'verified'),
    (v_broker2, 'WestGate Property Consultants', 'AG/GJ/AHMEDABAD/00789', array['Ahmedabad', 'Sanand'], array['Plots', 'Warehouses'], 5, 'submitted')
  on conflict (user_id) do nothing;

  -- 4. Insert Channel Partners details
  insert into public.channel_partners (user_id, agency_name, rera_registration_no, operating_cities, verification_status)
  values
    (v_cp1, 'Apex Skyline Channel Partners', 'AG/GJ/AHMEDABAD/00912', array['Ahmedabad', 'Surat'], 'verified'),
    (v_cp2, 'Sarkhej Horizon Associates', 'AG/GJ/AHMEDABAD/01045', array['Ahmedabad'], 'submitted')
  on conflict (user_id) do nothing;

  -- 5. Insert Sample Properties (2 published, 1 pending review)
  insert into public.properties (
    id, category, intent, title, description, asking_price, is_negotiable,
    bedrooms, bathrooms, balconies, carpet_area_sqft, built_up_area_sqft, plot_area_sq_yd,
    furnishing, floor_number, total_floors, parking_spaces, age_of_property, availability,
    country, state, city, locality, approx_lat, approx_lng, status, is_verified, published_at, created_by, updated_by
  )
  values
    (
      v_prop1, 'residential_apartment', 'sale',
      'Spacious 3BHK Apartment near Al-Asbab Society',
      'Well-ventilated 3BHK family apartment with spacious living area, 2 balconies, covered parking, lift access, and 24x7 gated security.',
      6800000, true, 3, 2, 2, 1420, 1680, null,
      'semi_furnished', 4, 7, 1, '2 Years', 'Ready to Move',
      'India', 'Gujarat', 'Ahmedabad', 'Juhapura', 22.99, 72.51, 'published', true, now(), v_owner1, v_owner1
    ),
    (
      v_prop2, 'commercial_office', 'rent',
      'Main Road Commercial Office & Showroom Floor',
      'Prime commercial floor ideal for corporate offices, clinics, or retail showrooms with dedicated parking and easy highway connectivity.',
      85000, true, null, 2, null, 2100, 2400, null,
      'semi_furnished', 1, 4, 3, '1 Year', 'Immediate',
      'India', 'Gujarat', 'Ahmedabad', 'Sarkhej', 22.98, 72.50, 'published', true, now(), v_owner2, v_owner2
    ),
    (
      v_prop3, 'plot', 'sale',
      'Corner Residential Villa Plot (320 Sq. Yd.)',
      'East-facing corner plot inside a well-planned gated residential layout with wide internal roads and clear boundary demarcation.',
      13500000, true, null, null, null, null, null, 320,
      'unfurnished', null, null, 0, 'New', 'Ready for Possession',
      'India', 'Gujarat', 'Ahmedabad', 'Makarba', 23.00, 72.50, 'submitted', false, null, v_owner2, v_owner2
    )
  on conflict (id) do nothing;

  -- Private details (NEVER exposed publicly)
  insert into public.property_private_details (
    property_id, owner_legal_name, owner_mobile, owner_email, relationship_to_property,
    ownership_authorization, full_address, google_maps_link, exact_lat, exact_lng, submitted_by
  )
  values
    (v_prop1, 'Imran Patel', '+91 98250 11001', 'imran.patel.owner@example.com', 'Owner', true, 'B-402, Sample Residency, Near 100ft Road, Juhapura, Ahmedabad', 'https://maps.google.com/?q=22.9935,72.5122', 22.9935, 72.5122, v_owner1),
    (v_prop2, 'Mehul Shah', '+91 98250 11002', 'mehul.shah.owner@example.com', 'Owner', true, '101, Horizon Trade Centre, Sarkhej Cross Road, Ahmedabad', 'https://maps.google.com/?q=22.9841,72.5015', 22.9841, 72.5015, v_owner2),
    (v_prop3, 'Mehul Shah', '+91 98250 11002', 'mehul.shah.owner@example.com', 'Owner', true, 'Plot 14, Green Avenue Layout, Makarba, Ahmedabad', 'https://maps.google.com/?q=23.0012,72.5044', 23.0012, 72.5044, v_owner2)
  on conflict (property_id) do nothing;

  insert into public.property_submissions (property_id, submitted_by, status)
  values
    (v_prop1, v_owner1, 'published'),
    (v_prop2, v_owner2, 'published'),
    (v_prop3, v_owner2, 'submitted')
  on conflict (property_id) do nothing;

  -- 6. Sample Buyer Requirement & Partnership Deal
  insert into public.buyer_requirements (user_id, preferred_city, preferred_locality, budget_min, budget_max, property_category, bedrooms, min_area_sqft, timeline, status)
  values (v_buyer1, 'Ahmedabad', 'Juhapura', 5500000, 7500000, 'residential_apartment', 3, 1300, 'Within 2 Months', 'submitted')
  on conflict do nothing;

  insert into public.partnership_deals (id, title, deal_type, property_id, city, locality, estimated_deal_value, proposed_brokerage_notes, status, created_by)
  values (v_deal1, '3BHK Mandate Collaboration — Juhapura', 'inventory_share', v_prop1, 'Ahmedabad', 'Juhapura', 6800000, 'Standard 2% total brokerage, 50/50 platform-partner split', 'under_review', v_broker1)
  on conflict (id) do nothing;
end $$;
