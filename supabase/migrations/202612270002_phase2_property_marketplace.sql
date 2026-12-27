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
-- 3. PROPERTIES (PUBLIC-SAFE FIELDS ONLY — NEVER STORE OWNER CONTACTS HERE)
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
-- 6. PROPERTY DOCUMENTS (PRIVATE BUCKET ONLY — SIGNED URL ACCESS)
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
-- 9. ENQUIRIES (ROUTED TO CENTRAL ADMIN DASHBOARD — NEVER PUBLIC)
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
