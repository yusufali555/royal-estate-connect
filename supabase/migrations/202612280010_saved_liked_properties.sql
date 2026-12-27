-- ============================================================================
-- PHASE 6E: CUSTOMER LIKED / SHORTLISTED PROPERTIES (SHOWN TO ADMIN FIRST)
-- ============================================================================

create table if not exists public.saved_properties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  requirement_code text,
  created_at timestamptz not null default now(),
  unique (user_id, property_id)
);

create index if not exists idx_saved_properties_user on public.saved_properties(user_id, created_at desc);

alter table public.saved_properties enable row level security;

drop policy if exists "saved_properties_select_own_or_staff" on public.saved_properties;
create policy "saved_properties_select_own_or_staff"
  on public.saved_properties for select to authenticated
  using (user_id = auth.uid() or public.is_internal_staff(auth.uid()));

drop policy if exists "saved_properties_insert_own" on public.saved_properties;
create policy "saved_properties_insert_own"
  on public.saved_properties for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "saved_properties_delete_own" on public.saved_properties;
create policy "saved_properties_delete_own"
  on public.saved_properties for delete to authenticated
  using (user_id = auth.uid());
