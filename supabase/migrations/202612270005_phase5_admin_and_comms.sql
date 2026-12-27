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
