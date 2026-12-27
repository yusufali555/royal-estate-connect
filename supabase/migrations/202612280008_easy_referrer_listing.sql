-- ============================================================================
-- PHASE 6C: EASY BROKER / REFERRER LISTING & OPTIONAL OWNER DETAILS
-- ============================================================================

-- 1. Allow optional owner details & full address in property_private_details
alter table public.property_private_details
  alter column owner_legal_name drop not null,
  alter column owner_mobile drop not null,
  alter column full_address drop not null;

-- 2. Track lister confirmation & commission eligibility
alter table public.property_private_details
  add column if not exists lister_type text not null default 'owner'
    check (lister_type in ('owner', 'broker_referrer')),
  add column if not exists commission_eligible boolean not null default false;

-- 3. Auto-approve 'broker' role on registration so anyone can refer/list immediately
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

  if requested_role_text in ('buyer', 'tenant', 'owner', 'seller', 'broker', 'channel_partner', 'builder') then
    assigned_role := requested_role_text::public.user_role;
  else
    assigned_role := 'buyer';
  end if;

  -- Consumer, owner, and independent broker/referrer roles are active immediately;
  -- Channel partners & builders still undergo admin verification.
  if assigned_role in ('channel_partner', 'builder') then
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
