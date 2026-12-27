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
-- 6. ROW LEVEL SECURITY (STRICT ISOLATION — ZERO ANON ACCESS)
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
