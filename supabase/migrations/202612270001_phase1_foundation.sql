-- ============================================================================
-- PHASE 1: FOUNDATION SCHEMA, ROLES, STAFF PERMISSIONS, SETTINGS & AUDIT LOGS
-- ============================================================================
-- Note: Designed for Supabase PostgreSQL with strict Row Level Security (RLS).
-- Public visitors can NEVER read private profile, role, or audit records.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. CONTROLLED ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum (
    'buyer',
    'tenant',
    'owner',
    'seller',
    'broker',
    'channel_partner',
    'builder',
    'admin',
    'staff'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.role_approval_status as enum (
    'pending',
    'approved',
    'rejected',
    'suspended'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.staff_role_type as enum (
    'super_admin',
    'property_verification_staff',
    'enquiry_manager',
    'deal_manager',
    'channel_partner_manager',
    'finance_manager',
    'support_staff'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum (
    'unverified',
    'submitted',
    'under_review',
    'verified',
    'rejected',
    'suspended'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. UPDATED_AT TRIGGER HELPER
-- ----------------------------------------------------------------------------
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. PROFILES (PRIVATE USER IDENTITY — NEVER EXPOSED PUBLICLY)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null,
  phone text,
  city text,
  state text,
  avatar_url text,
  verification_status public.verification_status not null default 'unverified',
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles(email);
create index if not exists idx_profiles_active on public.profiles(is_active) where deleted_at is null;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 4. USER ROLES (MULTI-ROLE SUPPORT WITH ADMIN APPROVAL FOR PROFESSIONALS)
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.user_role not null,
  status public.role_approval_status not null default 'pending',
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  notes text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles(user_id);
create index if not exists idx_user_roles_role_status on public.user_roles(role, status);

drop trigger if exists trg_user_roles_updated_at on public.user_roles;
create trigger trg_user_roles_updated_at
  before update on public.user_roles
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 5. STAFF PERMISSIONS (GRANULAR RBAC FOR INTERNAL TEAM)
-- ----------------------------------------------------------------------------
create table if not exists public.staff_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  staff_role public.staff_role_type not null,
  permissions jsonb not null default '{}'::jsonb,
  assigned_by uuid references public.profiles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, staff_role)
);

create index if not exists idx_staff_permissions_user_id on public.staff_permissions(user_id);

drop trigger if exists trg_staff_permissions_updated_at on public.staff_permissions;
create trigger trg_staff_permissions_updated_at
  before update on public.staff_permissions
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 6. PLATFORM SETTINGS (CONFIGURABLE BRANDING & DEFAULTS)
-- ----------------------------------------------------------------------------
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text,
  is_public boolean not null default false,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_platform_settings_updated_at on public.platform_settings;
create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row execute function public.update_updated_at_column();

insert into public.platform_settings (key, value, description, is_public)
values
  ('brand_identity', '{"name": "PropCentral", "tagline": "Centralized Real Estate Marketplace & Brokerage Network"}'::jsonb, 'Configurable platform branding', true),
  ('default_brokerage_splits', '{"two_party": {"platform": 50, "partner": 50}, "three_party": {"platform": 33.3333, "partner_a": 33.3333, "partner_b": 33.3334}, "direct_mandate": {"platform": 100}}'::jsonb, 'Default configurable brokerage split rules', false)
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- 7. AUDIT LOGS (APPEND-ONLY SECURITY & SENSITIVE DATA ACCESS LOG)
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_actor on public.audit_logs(actor_id, created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 8. SECURITY HELPER FUNCTIONS (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
create or replace function public.has_approved_role(uid uuid, target_role public.user_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = uid
      and ur.role = target_role
      and ur.status = 'approved'
      and p.is_active = true
      and p.deleted_at is null
  );
$$;

create or replace function public.is_super_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_permissions sp
    join public.profiles p on p.id = sp.user_id
    where sp.user_id = uid
      and sp.staff_role = 'super_admin'
      and sp.is_active = true
      and p.is_active = true
      and p.deleted_at is null
  )
  or public.has_approved_role(uid, 'admin');
$$;

create or replace function public.is_internal_staff(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin(uid)
  or exists (
    select 1
    from public.staff_permissions sp
    join public.profiles p on p.id = sp.user_id
    where sp.user_id = uid
      and sp.is_active = true
      and p.is_active = true
      and p.deleted_at is null
  );
$$;

-- ----------------------------------------------------------------------------
-- 9. AUTH SIGNUP TRIGGER (SAFE ROLE ASSIGNMENT — NEVER ALLOW SELF-ADMIN)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role_text text;
  assigned_role public.user_role;
  initial_status public.role_approval_status;
begin
  insert into public.profiles (id, full_name, email, phone, created_by, updated_by)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(trim(new.raw_user_meta_data->>'phone'), ''),
    new.id,
    new.id
  );

  requested_role_text := coalesce(new.raw_user_meta_data->>'requested_role', 'buyer');

  -- Strictly block self-registration as admin or staff
  if requested_role_text in ('buyer', 'tenant', 'owner', 'seller', 'broker', 'channel_partner', 'builder') then
    assigned_role := requested_role_text::public.user_role;
  else
    assigned_role := 'buyer';
  end if;

  -- Consumer & property-owner roles are active immediately; professional roles require admin verification
  if assigned_role in ('broker', 'channel_partner', 'builder') then
    initial_status := 'pending';
  else
    initial_status := 'approved';
  end if;

  insert into public.user_roles (user_id, role, status, created_by, updated_by)
  values (new.id, assigned_role, initial_status, new.id, new.id);

  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    new.id,
    assigned_role::text,
    'user_registered',
    'profiles',
    new.id::text,
    jsonb_build_object('requested_role', assigned_role::text, 'initial_status', initial_status::text)
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.staff_permissions enable row level security;
alter table public.platform_settings enable row level security;
alter table public.audit_logs enable row level security;

-- PROFILES: Only self or internal staff/admin can read; only self or super_admin can update
drop policy if exists "profiles_select_own_or_staff" on public.profiles;
create policy "profiles_select_own_or_staff"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "profiles_update_own_or_super_admin" on public.profiles;
create policy "profiles_update_own_or_super_admin"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_super_admin(auth.uid()))
  with check (id = auth.uid() or public.is_super_admin(auth.uid()));

-- USER_ROLES: Users see own roles; staff/admin see all; only super_admin can approve/modify
drop policy if exists "user_roles_select_own_or_staff" on public.user_roles;
create policy "user_roles_select_own_or_staff"
  on public.user_roles for select
  to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "user_roles_insert_self_non_admin" on public.user_roles;
create policy "user_roles_insert_self_non_admin"
  on public.user_roles for insert
  to authenticated
  with check (
    (user_id = auth.uid() and role not in ('admin', 'staff') and status = 'pending')
    or public.is_super_admin(auth.uid())
  );

drop policy if exists "user_roles_update_super_admin" on public.user_roles;
create policy "user_roles_update_super_admin"
  on public.user_roles for update
  to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- STAFF_PERMISSIONS: Only self or super_admin can read; only super_admin can mutate
drop policy if exists "staff_permissions_select" on public.staff_permissions;
create policy "staff_permissions_select"
  on public.staff_permissions for select
  to authenticated
  using (user_id = auth.uid() or public.is_super_admin(auth.uid()));

drop policy if exists "staff_permissions_manage_super_admin" on public.staff_permissions;
create policy "staff_permissions_manage_super_admin"
  on public.staff_permissions for all
  to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- PLATFORM_SETTINGS: Public can read is_public=true; staff can read all; super_admin can write
drop policy if exists "platform_settings_select" on public.platform_settings;
create policy "platform_settings_select"
  on public.platform_settings for select
  to anon, authenticated
  using (is_public = true or public.is_internal_staff(auth.uid()));

drop policy if exists "platform_settings_manage_super_admin" on public.platform_settings;
create policy "platform_settings_manage_super_admin"
  on public.platform_settings for all
  to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- AUDIT_LOGS: Only internal staff/super_admin can read; authenticated users can insert own events
drop policy if exists "audit_logs_select_staff" on public.audit_logs;
create policy "audit_logs_select_staff"
  on public.audit_logs for select
  to authenticated
  using (public.is_internal_staff(auth.uid()));

drop policy if exists "audit_logs_insert_authenticated" on public.audit_logs;
create policy "audit_logs_insert_authenticated"
  on public.audit_logs for insert
  to authenticated
  with check (actor_id = auth.uid() or public.is_internal_staff(auth.uid()));
