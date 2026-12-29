-- ============================================================================
-- CLEANUP SAMPLE DATA (REMOVES ONLY THE 7 @example.com SEED RECORDS)
-- Run each numbered QUERY in order in Supabase SQL Editor (+ New Query).
-- Safe: Does NOT touch your own Admin account or any real registered users.
-- ============================================================================

-- [QUERY 1] Delete sample properties (cascades to private details & submissions)
delete from public.properties
where id in (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
);

-- [QUERY 2] Clear audit_logs referencing sample users
delete from public.audit_logs
where actor_id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444401'
);

-- [QUERY 3] Delete sample user_roles
delete from public.user_roles
where user_id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444401'
);

-- [QUERY 3B] Delete sample partnership deals
delete from public.partnership_deals
where created_by in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444401'
);

-- [QUERY 4] Delete sample profiles (cascades to brokers, CPs & requirements)
delete from public.profiles
where id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444401'
);

-- [QUERY 5] Delete the 7 sample auth.users
delete from auth.users
where id in (
  '11111111-1111-4111-8111-111111111101',
  '11111111-1111-4111-8111-111111111102',
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '33333333-3333-4333-8333-333333333301',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444401'
);
