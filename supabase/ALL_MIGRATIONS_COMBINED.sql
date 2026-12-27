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
-- 3. PROFILES (PRIVATE USER IDENTITY â€” NEVER EXPOSED PUBLICLY)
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
-- 9. AUTH SIGNUP TRIGGER (SAFE ROLE ASSIGNMENT â€” NEVER ALLOW SELF-ADMIN)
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
-- ============================================================================
-- PHASE 2: PROPERTY MARKETPLACE, PRIVACY SEPARATION, MEDIA & ENQUIRIES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CONTROLLED ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.property_category as enum (
    'residential_apartment',
    'independent_house',
    'villa',
    'plot',
    'agricultural_land',
    'commercial_office',
    'shop',
    'warehouse',
    'industrial_property',
    'new_builder_project',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.listing_intent as enum ('sale', 'rent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.listing_status as enum (
    'draft',
    'submitted',
    'under_review',
    'correction_required',
    'approved',
    'published',
    'paused',
    'rejected',
    'expired',
    'sold',
    'rented'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.furnishing_status as enum (
    'unfurnished',
    'semi_furnished',
    'fully_furnished'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.media_type as enum ('photo', 'video', 'floor_plan');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enquiry_status as enum (
    'new',
    'assigned',
    'contacted',
    'site_visit_scheduled',
    'qualified',
    'closed',
    'spam'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. SEQUENCES FOR HUMAN-READABLE PUBLIC / REFERENCE IDS
-- ----------------------------------------------------------------------------
create sequence if not exists public.seq_public_listing_id start 1001;
create sequence if not exists public.seq_submission_code start 1001;
create sequence if not exists public.seq_enquiry_code start 1001;

-- ----------------------------------------------------------------------------
-- 3. PROPERTIES (PUBLIC-SAFE FIELDS ONLY â€” NEVER STORE OWNER CONTACTS HERE)
-- ----------------------------------------------------------------------------
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  public_listing_id text unique not null default ('PC-PUB-' || nextval('public.seq_public_listing_id')::text),
  category public.property_category not null,
  intent public.listing_intent not null,
  title text not null check (char_length(trim(title)) >= 5),
  description text not null check (char_length(trim(description)) >= 20),
  asking_price numeric(15, 2) not null check (asking_price > 0),
  is_negotiable boolean not null default true,

  -- Specifications
  bedrooms integer check (bedrooms is null or bedrooms >= 0),
  bathrooms integer check (bathrooms is null or bathrooms >= 0),
  balconies integer check (balconies is null or balconies >= 0),
  carpet_area_sqft numeric(12, 2) check (carpet_area_sqft is null or carpet_area_sqft > 0),
  built_up_area_sqft numeric(12, 2) check (built_up_area_sqft is null or built_up_area_sqft > 0),
  furnishing public.furnishing_status default 'unfurnished',
  floor_number integer,
  total_floors integer check (total_floors is null or total_floors >= 0),
  parking_spaces integer not null default 0 check (parking_spaces >= 0),
  age_of_property text,
  availability text not null default 'Ready to Move',

  -- General Location ONLY (No exact street address or exact GPS)
  country text not null default 'India',
  state text not null,
  city text not null,
  locality text not null,
  approx_lat numeric(6, 2),
  approx_lng numeric(6, 2),

  -- Governance
  status public.listing_status not null default 'submitted',
  is_verified boolean not null default false,
  is_featured boolean not null default false,
  published_at timestamptz,
  deleted_at timestamptz,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_properties_public_search
  on public.properties(status, intent, category, city, locality)
  where deleted_at is null;
create index if not exists idx_properties_created_by on public.properties(created_by);

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 4. PROPERTY PRIVATE DETAILS (STRICTLY RESTRICTED TO OWNER & STAFF)
-- ----------------------------------------------------------------------------
create table if not exists public.property_private_details (
  property_id uuid primary key references public.properties(id) on delete cascade,
  owner_legal_name text not null,
  owner_mobile text not null,
  owner_email text,
  relationship_to_property text not null,
  ownership_authorization boolean not null default false,
  full_address text not null,
  exact_lat numeric(10, 7),
  exact_lng numeric(10, 7),
  submitted_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_property_private_details_updated_at on public.property_private_details;
create trigger trg_property_private_details_updated_at
  before update on public.property_private_details
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 5. PROPERTY MEDIA (WATERMARKED PUBLIC PHOTOS / FLOOR PLANS)
-- ----------------------------------------------------------------------------
create table if not exists public.property_media (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  media_type public.media_type not null default 'photo',
  storage_path text not null,
  public_url text,
  is_watermarked boolean not null default false,
  sort_order integer not null default 0,
  is_approved boolean not null default false,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_property_media_property on public.property_media(property_id, sort_order);

-- ----------------------------------------------------------------------------
-- 6. PROPERTY DOCUMENTS (PRIVATE BUCKET ONLY â€” SIGNED URL ACCESS)
-- ----------------------------------------------------------------------------
create table if not exists public.property_documents (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  document_type text not null,
  storage_path text not null,
  file_name text not null,
  file_size_bytes bigint,
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_property_documents_property on public.property_documents(property_id);

-- ----------------------------------------------------------------------------
-- 7. PROPERTY AMENITIES
-- ----------------------------------------------------------------------------
create table if not exists public.property_amenities (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  amenity text not null,
  unique (property_id, amenity)
);

-- ----------------------------------------------------------------------------
-- 8. PROPERTY SUBMISSIONS (REVIEW WORKFLOW & AUTOMATED LEAKAGE FLAGS)
-- ----------------------------------------------------------------------------
create table if not exists public.property_submissions (
  id uuid primary key default gen_random_uuid(),
  submission_code text unique not null default ('SUB-' || nextval('public.seq_submission_code')::text),
  property_id uuid not null unique references public.properties(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id),
  status public.listing_status not null default 'submitted',
  leakage_flags jsonb not null default '[]'::jsonb,
  admin_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_property_submissions_status on public.property_submissions(status, created_at desc);

drop trigger if exists trg_property_submissions_updated_at on public.property_submissions;
create trigger trg_property_submissions_updated_at
  before update on public.property_submissions
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 9. ENQUIRIES (ROUTED TO CENTRAL ADMIN DASHBOARD â€” NEVER PUBLIC)
-- ----------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  enquiry_code text unique not null default ('ENQ-' || nextval('public.seq_enquiry_code')::text),
  property_id uuid not null references public.properties(id) on delete cascade,
  visitor_user_id uuid references public.profiles(id),
  visitor_name text not null check (char_length(trim(visitor_name)) >= 2),
  visitor_phone text not null check (char_length(trim(visitor_phone)) >= 6),
  visitor_email text,
  budget text,
  message text,
  preferred_contact_time text,
  status public.enquiry_status not null default 'new',
  assigned_staff_id uuid references public.profiles(id),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_property on public.enquiries(property_id, created_at desc);
create index if not exists idx_enquiries_status on public.enquiries(status, created_at desc);

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.properties enable row level security;
alter table public.property_private_details enable row level security;
alter table public.property_media enable row level security;
alter table public.property_documents enable row level security;
alter table public.property_amenities enable row level security;
alter table public.property_submissions enable row level security;
alter table public.enquiries enable row level security;

-- PROPERTIES: Anon/Public sees ONLY published & non-deleted properties
drop policy if exists "properties_select_public_or_owner_or_staff" on public.properties;
create policy "properties_select_public_or_owner_or_staff"
  on public.properties for select
  to anon, authenticated
  using (
    (status = 'published' and deleted_at is null)
    or created_by = auth.uid()
    or public.is_internal_staff(auth.uid())
  );

drop policy if exists "properties_insert_authenticated" on public.properties;
create policy "properties_insert_authenticated"
  on public.properties for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and status in ('draft', 'submitted')
  );

drop policy if exists "properties_update_owner_or_staff" on public.properties;
create policy "properties_update_owner_or_staff"
  on public.properties for update
  to authenticated
  using (
    (created_by = auth.uid() and status in ('draft', 'correction_required'))
    or public.is_internal_staff(auth.uid())
  )
  with check (
    (created_by = auth.uid() and status in ('draft', 'submitted', 'correction_required'))
    or public.is_internal_staff(auth.uid())
  );

-- PROPERTY PRIVATE DETAILS: ZERO anon access. Only submitter or internal staff
drop policy if exists "private_details_select_owner_or_staff" on public.property_private_details;
create policy "private_details_select_owner_or_staff"
  on public.property_private_details for select
  to authenticated
  using (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "private_details_insert_owner" on public.property_private_details;
create policy "private_details_insert_owner"
  on public.property_private_details for insert
  to authenticated
  with check (submitted_by = auth.uid());

drop policy if exists "private_details_update_owner_or_staff" on public.property_private_details;
create policy "private_details_update_owner_or_staff"
  on public.property_private_details for update
  to authenticated
  using (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()))
  with check (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()));

-- PROPERTY MEDIA: Public sees media only for published properties
drop policy if exists "property_media_select" on public.property_media;
create policy "property_media_select"
  on public.property_media for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_id
        and ((p.status = 'published' and p.deleted_at is null) or p.created_by = auth.uid())
    )
    or public.is_internal_staff(auth.uid())
  );

drop policy if exists "property_media_insert_owner" on public.property_media;
create policy "property_media_insert_owner"
  on public.property_media for insert
  to authenticated
  with check (uploaded_by = auth.uid());

drop policy if exists "property_media_update_staff" on public.property_media;
create policy "property_media_update_staff"
  on public.property_media for update
  to authenticated
  using (public.is_internal_staff(auth.uid()));

-- PROPERTY DOCUMENTS: ZERO anon access. Only uploader or internal staff
drop policy if exists "property_documents_select_owner_or_staff" on public.property_documents;
create policy "property_documents_select_owner_or_staff"
  on public.property_documents for select
  to authenticated
  using (uploaded_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "property_documents_insert_owner" on public.property_documents;
create policy "property_documents_insert_owner"
  on public.property_documents for insert
  to authenticated
  with check (uploaded_by = auth.uid());

-- PROPERTY AMENITIES
drop policy if exists "property_amenities_select" on public.property_amenities;
create policy "property_amenities_select"
  on public.property_amenities for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_id
        and ((p.status = 'published' and p.deleted_at is null) or p.created_by = auth.uid())
    )
    or public.is_internal_staff(auth.uid())
  );

drop policy if exists "property_amenities_insert_owner" on public.property_amenities;
create policy "property_amenities_insert_owner"
  on public.property_amenities for insert
  to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_id and p.created_by = auth.uid()
    )
  );

-- PROPERTY SUBMISSIONS
drop policy if exists "property_submissions_select_owner_or_staff" on public.property_submissions;
create policy "property_submissions_select_owner_or_staff"
  on public.property_submissions for select
  to authenticated
  using (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "property_submissions_insert_owner" on public.property_submissions;
create policy "property_submissions_insert_owner"
  on public.property_submissions for insert
  to authenticated
  with check (submitted_by = auth.uid());

drop policy if exists "property_submissions_update_staff" on public.property_submissions;
create policy "property_submissions_update_staff"
  on public.property_submissions for update
  to authenticated
  using (public.is_internal_staff(auth.uid()));

-- ENQUIRIES: Anyone can submit; only internal staff or the submitting user can read
drop policy if exists "enquiries_insert_public" on public.enquiries;
create policy "enquiries_insert_public"
  on public.enquiries for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'published' and p.deleted_at is null
    )
  );

drop policy if exists "enquiries_select_staff_or_self" on public.enquiries;
create policy "enquiries_select_staff_or_self"
  on public.enquiries for select
  to authenticated
  using (visitor_user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "enquiries_update_staff" on public.enquiries;
create policy "enquiries_update_staff"
  on public.enquiries for update
  to authenticated
  using (public.is_internal_staff(auth.uid()));

-- ----------------------------------------------------------------------------
-- 11. SUPABASE STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('property-public-media', 'property-public-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('property-private-docs', 'property-private-docs', false)
on conflict (id) do nothing;

-- Public media bucket: authenticated upload; public read
drop policy if exists "public_media_read" on storage.objects;
create policy "public_media_read"
  on storage.objects for select
  to public
  using (bucket_id = 'property-public-media');

drop policy if exists "public_media_insert" on storage.objects;
create policy "public_media_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'property-public-media');

-- Private docs bucket: NEVER public. Only uploader or internal staff
drop policy if exists "private_docs_insert" on storage.objects;
create policy "private_docs_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'property-private-docs' and owner = auth.uid());

drop policy if exists "private_docs_select_owner_or_staff" on storage.objects;
create policy "private_docs_select_owner_or_staff"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'property-private-docs'
    and (owner = auth.uid() or public.is_internal_staff(auth.uid()))
  );
-- ============================================================================
-- PHASE 3: PROFESSIONAL NETWORK, CHANNEL PARTNER HUB & REQUIREMENT MATCHING
-- ============================================================================

create sequence if not exists public.seq_project_code start 1001;
create sequence if not exists public.seq_buyer_req_code start 1001;
create sequence if not exists public.seq_tenant_req_code start 1001;

-- ----------------------------------------------------------------------------
-- 1. BROKERS (IDENTITIES PRIVATE TO PUBLIC)
-- ----------------------------------------------------------------------------
create table if not exists public.brokers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  firm_name text,
  rera_registration_no text,
  operating_cities text[] not null default '{}',
  specializations text[] not null default '{}',
  experience_years integer check (experience_years is null or experience_years >= 0),
  verification_status public.verification_status not null default 'submitted',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_brokers_updated_at on public.brokers;
create trigger trg_brokers_updated_at
  before update on public.brokers
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 2. CHANNEL PARTNERS (IDENTITIES PRIVATE TO PUBLIC)
-- ----------------------------------------------------------------------------
create table if not exists public.channel_partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  agency_name text not null,
  rera_registration_no text,
  operating_cities text[] not null default '{}',
  verification_status public.verification_status not null default 'submitted',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_channel_partners_updated_at on public.channel_partners;
create trigger trg_channel_partners_updated_at
  before update on public.channel_partners
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 3. BUILDERS & DEVELOPERS
-- ----------------------------------------------------------------------------
create table if not exists public.builders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  company_name text not null,
  rera_developer_id text,
  headquarters_city text,
  website_url text,
  verification_status public.verification_status not null default 'submitted',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_builders_updated_at on public.builders;
create trigger trg_builders_updated_at
  before update on public.builders
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 4. BUILDER PROJECTS & INVENTORY (CHANNEL PARTNER HUB)
-- ----------------------------------------------------------------------------
create table if not exists public.builder_projects (
  id uuid primary key default gen_random_uuid(),
  project_code text unique not null default ('PRJ-' || nextval('public.seq_project_code')::text),
  builder_id uuid not null references public.builders(id) on delete cascade,
  project_name text not null,
  rera_number text,
  city text not null,
  locality text not null,
  description text not null,
  specifications jsonb not null default '{}'::jsonb,
  brochure_url text,
  commission_terms_private text,
  status public.listing_status not null default 'submitted',
  is_verified boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_builder_projects_status on public.builder_projects(status, city);

drop trigger if exists trg_builder_projects_updated_at on public.builder_projects;
create trigger trg_builder_projects_updated_at
  before update on public.builder_projects
  for each row execute function public.update_updated_at_column();

create table if not exists public.project_inventory (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.builder_projects(id) on delete cascade,
  unit_type text not null,
  carpet_area_sqft numeric(12, 2),
  asking_price numeric(15, 2) not null check (asking_price > 0),
  available_units integer not null default 1 check (available_units >= 0),
  status text not null default 'available',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. BUYER & TENANT REQUIREMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.buyer_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_code text unique not null default ('REQ-B-' || nextval('public.seq_buyer_req_code')::text),
  user_id uuid not null references public.profiles(id) on delete cascade,
  preferred_city text not null,
  preferred_locality text,
  budget_min numeric(15, 2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(15, 2) not null check (budget_max > 0),
  property_category public.property_category not null,
  bedrooms integer,
  min_area_sqft numeric(12, 2),
  furnishing public.furnishing_status,
  preferred_amenities text[] not null default '{}',
  timeline text,
  additional_notes text,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'matched', 'closed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_buyer_req_user on public.buyer_requirements(user_id, created_at desc);

drop trigger if exists trg_buyer_requirements_updated_at on public.buyer_requirements;
create trigger trg_buyer_requirements_updated_at
  before update on public.buyer_requirements
  for each row execute function public.update_updated_at_column();

create table if not exists public.tenant_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_code text unique not null default ('REQ-T-' || nextval('public.seq_tenant_req_code')::text),
  user_id uuid not null references public.profiles(id) on delete cascade,
  preferred_city text not null,
  preferred_locality text,
  budget_min numeric(15, 2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(15, 2) not null check (budget_max > 0),
  property_category public.property_category not null,
  bedrooms integer,
  min_area_sqft numeric(12, 2),
  furnishing public.furnishing_status,
  preferred_amenities text[] not null default '{}',
  timeline text,
  additional_notes text,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'matched', 'closed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tenant_req_user on public.tenant_requirements(user_id, created_at desc);

drop trigger if exists trg_tenant_requirements_updated_at on public.tenant_requirements;
create trigger trg_tenant_requirements_updated_at
  before update on public.tenant_requirements
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 6. REQUIREMENT MATCHES (ADMIN MATCHING ENGINE RECORDS)
-- ----------------------------------------------------------------------------
create table if not exists public.requirement_matches (
  id uuid primary key default gen_random_uuid(),
  requirement_type text not null check (requirement_type in ('buyer', 'tenant')),
  requirement_id uuid not null,
  property_id uuid not null references public.properties(id) on delete cascade,
  match_score integer not null check (match_score >= 0 and match_score <= 100),
  score_breakdown jsonb not null default '{}'::jsonb,
  status text not null default 'suggested' check (status in ('suggested', 'admin_approved', 'shared_with_buyer', 'rejected')),
  matched_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (requirement_type, requirement_id, property_id)
);

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.brokers enable row level security;
alter table public.channel_partners enable row level security;
alter table public.builders enable row level security;
alter table public.builder_projects enable row level security;
alter table public.project_inventory enable row level security;
alter table public.buyer_requirements enable row level security;
alter table public.tenant_requirements enable row level security;
alter table public.requirement_matches enable row level security;

-- Brokers / Channel Partners / Builders: Private to self or internal staff
drop policy if exists "brokers_select_own_or_staff" on public.brokers;
create policy "brokers_select_own_or_staff"
  on public.brokers for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "brokers_upsert_own" on public.brokers;
create policy "brokers_upsert_own"
  on public.brokers for all to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()))
  with check (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "cp_select_own_or_staff" on public.channel_partners;
create policy "cp_select_own_or_staff"
  on public.channel_partners for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "cp_upsert_own" on public.channel_partners;
create policy "cp_upsert_own"
  on public.channel_partners for all to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()))
  with check (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "builders_select_own_or_staff" on public.builders;
create policy "builders_select_own_or_staff"
  on public.builders for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "builders_upsert_own" on public.builders;
create policy "builders_upsert_own"
  on public.builders for all to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()))
  with check (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

-- Builder Projects: Published visible to authenticated/public (never query commission_terms_private publicly!)
drop policy if exists "builder_projects_select" on public.builder_projects;
create policy "builder_projects_select"
  on public.builder_projects for select to anon, authenticated
  using (
    status = 'published'
    or created_by = auth.uid()
    or public.is_internal_staff(auth.uid())
  );

drop policy if exists "builder_projects_insert_builder" on public.builder_projects;
create policy "builder_projects_insert_builder"
  on public.builder_projects for insert to authenticated
  with check (created_by = auth.uid());

drop policy if exists "builder_projects_update_owner_or_staff" on public.builder_projects;
create policy "builder_projects_update_owner_or_staff"
  on public.builder_projects for update to authenticated
  using (created_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "project_inventory_select" on public.project_inventory;
create policy "project_inventory_select"
  on public.project_inventory for select to anon, authenticated
  using (
    exists (
      select 1 from public.builder_projects bp
      where bp.id = project_id
        and (bp.status = 'published' or bp.created_by = auth.uid() or public.is_internal_staff(auth.uid()))
    )
  );

drop policy if exists "project_inventory_manage" on public.project_inventory;
create policy "project_inventory_manage"
  on public.project_inventory for all to authenticated
  using (
    exists (
      select 1 from public.builder_projects bp
      where bp.id = project_id and (bp.created_by = auth.uid() or public.is_internal_staff(auth.uid()))
    )
  );

-- Requirements: Strictly private to owner or internal staff
drop policy if exists "buyer_req_select" on public.buyer_requirements;
create policy "buyer_req_select"
  on public.buyer_requirements for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "buyer_req_insert" on public.buyer_requirements;
create policy "buyer_req_insert"
  on public.buyer_requirements for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "buyer_req_update" on public.buyer_requirements;
create policy "buyer_req_update"
  on public.buyer_requirements for update to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "tenant_req_select" on public.tenant_requirements;
create policy "tenant_req_select"
  on public.tenant_requirements for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "tenant_req_insert" on public.tenant_requirements;
create policy "tenant_req_insert"
  on public.tenant_requirements for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "tenant_req_update" on public.tenant_requirements;
create policy "tenant_req_update"
  on public.tenant_requirements for update to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

-- Requirement matches: Internal staff only
drop policy if exists "req_matches_staff_only" on public.requirement_matches;
create policy "req_matches_staff_only"
  on public.requirement_matches for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));
-- ============================================================================
-- PHASE 4: PARTNERSHIP DEALS, BROKERAGE AGREEMENTS & SETTLEMENT LEDGER
-- ============================================================================

create sequence if not exists public.seq_deal_code start 1001;
create sequence if not exists public.seq_agreement_code start 1001;

-- ----------------------------------------------------------------------------
-- 1. CONTROLLED ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.deal_status as enum (
    'draft',
    'submitted',
    'under_review',
    'matching',
    'invitation_sent',
    'negotiation',
    'agreement_pending',
    'agreement_signed',
    'site_visit',
    'offer_made',
    'negotiation_in_progress',
    'booking',
    'transaction_completed',
    'brokerage_pending',
    'brokerage_received',
    'settlement_completed',
    'cancelled',
    'disputed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.invitation_status as enum (
    'pending',
    'accepted',
    'rejected',
    'expired'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.agreement_type as enum (
    'two_party',
    'three_party',
    'direct_mandate',
    'custom_percentage',
    'fixed_fee'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.agreement_status as enum (
    'draft',
    'pending_signatures',
    'signed',
    'voided'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.transaction_status as enum (
    'pending',
    'partial',
    'paid',
    'settled'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. PARTNERSHIP DEALS (STRICTLY PRIVATE)
-- ----------------------------------------------------------------------------
create table if not exists public.partnership_deals (
  id uuid primary key default gen_random_uuid(),
  deal_code text unique not null default ('DEAL-' || nextval('public.seq_deal_code')::text),
  title text not null check (char_length(trim(title)) >= 5),
  deal_type text not null default 'collaboration' check (deal_type in ('inventory_share', 'requirement_share', 'collaboration')),
  property_id uuid references public.properties(id) on delete set null,
  city text not null,
  locality text,
  estimated_deal_value numeric(15, 2) check (estimated_deal_value is null or estimated_deal_value > 0),
  proposed_brokerage_notes text,
  status public.deal_status not null default 'submitted',
  created_by uuid not null references public.profiles(id),
  assigned_staff_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_partnership_deals_status on public.partnership_deals(status, created_at desc);

drop trigger if exists trg_partnership_deals_updated_at on public.partnership_deals;
create trigger trg_partnership_deals_updated_at
  before update on public.partnership_deals
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 3. DEAL PARTICIPANTS & INVITATIONS
-- ----------------------------------------------------------------------------
create table if not exists public.deal_participants (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.partnership_deals(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  participant_role text not null,
  display_alias text not null,
  is_platform boolean not null default false,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_deal_participants_deal on public.deal_participants(deal_id);
create index if not exists idx_deal_participants_user on public.deal_participants(user_id);

create table if not exists public.deal_invitations (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.partnership_deals(id) on delete cascade,
  invited_by uuid not null references public.profiles(id),
  invited_user_id uuid not null references public.profiles(id),
  proposed_split_pct numeric(7, 4) check (proposed_split_pct is null or (proposed_split_pct >= 0 and proposed_split_pct <= 100)),
  message text,
  status public.invitation_status not null default 'pending',
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. BROKERAGE AGREEMENTS, ALLOCATIONS & TRANSACTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.brokerage_agreements (
  id uuid primary key default gen_random_uuid(),
  agreement_code text unique not null default ('AGR-' || nextval('public.seq_agreement_code')::text),
  deal_id uuid not null references public.partnership_deals(id) on delete cascade,
  agreement_type public.agreement_type not null,
  total_agreed_brokerage numeric(15, 2) not null check (total_agreed_brokerage > 0),
  status public.agreement_status not null default 'draft',
  terms_summary text,
  signed_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_brokerage_agreements_updated_at on public.brokerage_agreements;
create trigger trg_brokerage_agreements_updated_at
  before update on public.brokerage_agreements
  for each row execute function public.update_updated_at_column();

create table if not exists public.brokerage_allocations (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.brokerage_agreements(id) on delete cascade,
  participant_label text not null,
  user_id uuid references public.profiles(id) on delete set null,
  is_platform boolean not null default false,
  share_percentage numeric(7, 4) not null check (share_percentage >= 0 and share_percentage <= 100),
  allocated_amount numeric(15, 2) not null check (allocated_amount >= 0),
  settled_amount numeric(15, 2) not null default 0 check (settled_amount >= 0),
  settlement_status public.transaction_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists idx_brokerage_allocations_agreement on public.brokerage_allocations(agreement_id);

-- Prevent allocations on an agreement from exceeding total_agreed_brokerage
create or replace function public.check_brokerage_allocation_cap()
returns trigger
language plpgsql
as $$
declare
  total_agreed numeric(15, 2);
  current_sum numeric(15, 2);
begin
  select total_agreed_brokerage into total_agreed
  from public.brokerage_agreements
  where id = new.agreement_id;

  select coalesce(sum(allocated_amount), 0) into current_sum
  from public.brokerage_allocations
  where agreement_id = new.agreement_id
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if (current_sum + new.allocated_amount) > (total_agreed + 0.01) then
    raise exception 'Allocated brokerage sum exceeds total_agreed_brokerage';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_check_brokerage_allocation_cap on public.brokerage_allocations;
create trigger trg_check_brokerage_allocation_cap
  before insert or update on public.brokerage_allocations
  for each row execute function public.check_brokerage_allocation_cap();

create table if not exists public.brokerage_transactions (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.brokerage_agreements(id) on delete cascade,
  allocation_id uuid references public.brokerage_allocations(id) on delete set null,
  amount numeric(15, 2) not null check (amount > 0),
  payment_direction text not null check (payment_direction in ('received_by_platform', 'settled_to_partner')),
  reference_no text,
  payment_date date not null default current_date,
  notes text,
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. SITE VISITS
-- ----------------------------------------------------------------------------
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references public.partnership_deals(id) on delete set null,
  property_id uuid references public.properties(id) on delete set null,
  requested_by uuid references public.profiles(id) on delete set null,
  scheduled_for timestamptz,
  coordinated_by uuid references public.profiles(id) on delete set null,
  status text not null default 'requested' check (status in ('requested', 'scheduled', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (STRICT ISOLATION â€” ZERO ANON ACCESS)
-- ----------------------------------------------------------------------------
alter table public.partnership_deals enable row level security;
alter table public.deal_participants enable row level security;
alter table public.deal_invitations enable row level security;
alter table public.brokerage_agreements enable row level security;
alter table public.brokerage_allocations enable row level security;
alter table public.brokerage_transactions enable row level security;
alter table public.site_visits enable row level security;

create or replace function public.is_deal_participant(d_id uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.partnership_deals d
    where d.id = d_id and d.created_by = uid
  )
  or exists (
    select 1 from public.deal_participants dp
    where dp.deal_id = d_id and dp.user_id = uid
  )
  or exists (
    select 1 from public.deal_invitations di
    where di.deal_id = d_id and di.invited_user_id = uid
  );
$$;

drop policy if exists "deals_select_participant_or_staff" on public.partnership_deals;
create policy "deals_select_participant_or_staff"
  on public.partnership_deals for select to authenticated
  using (public.is_deal_participant(id, auth.uid()) or public.is_internal_staff(auth.uid()));

drop policy if exists "deals_insert_authenticated" on public.partnership_deals;
create policy "deals_insert_authenticated"
  on public.partnership_deals for insert to authenticated
  with check (created_by = auth.uid());

drop policy if exists "deals_update_staff_or_creator" on public.partnership_deals;
create policy "deals_update_staff_or_creator"
  on public.partnership_deals for update to authenticated
  using (created_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "participants_select" on public.deal_participants;
create policy "participants_select"
  on public.deal_participants for select to authenticated
  using (public.is_deal_participant(deal_id, auth.uid()) or public.is_internal_staff(auth.uid()));

drop policy if exists "participants_manage_staff" on public.deal_participants;
create policy "participants_manage_staff"
  on public.deal_participants for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "invitations_select" on public.deal_invitations;
create policy "invitations_select"
  on public.deal_invitations for select to authenticated
  using (invited_user_id = auth.uid() or invited_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "invitations_manage" on public.deal_invitations;
create policy "invitations_manage"
  on public.deal_invitations for all to authenticated
  using (invited_user_id = auth.uid() or invited_by = auth.uid() or public.is_internal_staff(auth.uid()))
  with check (invited_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "agreements_select" on public.brokerage_agreements;
create policy "agreements_select"
  on public.brokerage_agreements for select to authenticated
  using (public.is_deal_participant(deal_id, auth.uid()) or public.is_internal_staff(auth.uid()));

drop policy if exists "agreements_manage_staff" on public.brokerage_agreements;
create policy "agreements_manage_staff"
  on public.brokerage_agreements for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "allocations_select" on public.brokerage_allocations;
create policy "allocations_select"
  on public.brokerage_allocations for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "allocations_manage_staff" on public.brokerage_allocations;
create policy "allocations_manage_staff"
  on public.brokerage_allocations for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "transactions_staff_only" on public.brokerage_transactions;
create policy "transactions_staff_only"
  on public.brokerage_transactions for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "site_visits_select" on public.site_visits;
create policy "site_visits_select"
  on public.site_visits for select to authenticated
  using (requested_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "site_visits_insert" on public.site_visits;
create policy "site_visits_insert"
  on public.site_visits for insert to authenticated
  with check (requested_by = auth.uid() or public.is_internal_staff(auth.uid()));
-- ============================================================================
-- PHASE 5: ADMIN COMMAND CENTRE, VERIFICATION, MESSAGING & NOTIFICATIONS
-- ============================================================================

create sequence if not exists public.seq_complaint_code start 1001;

-- ----------------------------------------------------------------------------
-- 1. ENQUIRY ASSIGNMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.enquiry_assignments (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  staff_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id),
  notes text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. INTERNAL MESSAGES (WITH AUTOMATED CONTACT-LEAKAGE FLAGGING)
-- ----------------------------------------------------------------------------
create table if not exists public.internal_messages (
  id uuid primary key default gen_random_uuid(),
  thread_type text not null check (thread_type in ('enquiry', 'deal', 'support')),
  thread_ref_id text not null,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(trim(body)) >= 1),
  leakage_flags jsonb not null default '[]'::jsonb,
  is_flagged boolean not null default false,
  is_internal_note boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_internal_messages_thread on public.internal_messages(thread_type, thread_ref_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 3. IN-APP NOTIFICATIONS
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null,
  title text not null,
  message text not null,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. VERIFICATION RECORDS
-- ----------------------------------------------------------------------------
create table if not exists public.verification_records (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  verification_type text not null check (
    verification_type in (
      'phone',
      'email',
      'identity',
      'property_ownership',
      'broker',
      'rera',
      'builder',
      'project'
    )
  ),
  status public.verification_status not null default 'submitted',
  notes text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_verification_records_updated_at on public.verification_records;
create trigger trg_verification_records_updated_at
  before update on public.verification_records
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 5. REPORTS & COMPLAINTS
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  reported_by uuid references public.profiles(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_code text unique not null default ('CMP-' || nextval('public.seq_complaint_code')::text),
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  deal_id uuid references public.partnership_deals(id) on delete set null,
  subject text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'closed')),
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.enquiry_assignments enable row level security;
alter table public.internal_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.verification_records enable row level security;
alter table public.reports enable row level security;
alter table public.complaints enable row level security;

drop policy if exists "enquiry_assignments_staff" on public.enquiry_assignments;
create policy "enquiry_assignments_staff"
  on public.enquiry_assignments for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "internal_messages_select" on public.internal_messages;
create policy "internal_messages_select"
  on public.internal_messages for select to authenticated
  using (
    public.is_internal_staff(auth.uid())
    or (
      is_internal_note = false
      and (sender_id = auth.uid() or recipient_id = auth.uid())
    )
  );

drop policy if exists "internal_messages_insert" on public.internal_messages;
create policy "internal_messages_insert"
  on public.internal_messages for insert to authenticated
  with check (sender_id = auth.uid());

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "notifications_insert_staff" on public.notifications;
create policy "notifications_insert_staff"
  on public.notifications for insert to authenticated
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "verification_records_select" on public.verification_records;
create policy "verification_records_select"
  on public.verification_records for select to authenticated
  using (target_user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "verification_records_manage_staff" on public.verification_records;
create policy "verification_records_manage_staff"
  on public.verification_records for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "reports_insert_auth" on public.reports;
create policy "reports_insert_auth"
  on public.reports for insert to authenticated
  with check (reported_by = auth.uid());

drop policy if exists "reports_manage_staff" on public.reports;
create policy "reports_manage_staff"
  on public.reports for all to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));

drop policy if exists "complaints_select" on public.complaints;
create policy "complaints_select"
  on public.complaints for select to authenticated
  using (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "complaints_insert" on public.complaints;
create policy "complaints_insert"
  on public.complaints for insert to authenticated
  with check (submitted_by = auth.uid());

drop policy if exists "complaints_update_staff" on public.complaints;
create policy "complaints_update_staff"
  on public.complaints for update to authenticated
  using (public.is_internal_staff(auth.uid()));
