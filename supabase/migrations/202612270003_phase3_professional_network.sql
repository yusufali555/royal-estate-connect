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
