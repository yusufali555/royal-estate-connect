-- ============================================================================
-- PHASE 6F: OWNER LISTING CONTROLS (EDIT/PAUSE/SOLD/RENTED) & SITE VISITS
-- ============================================================================

-- 1. Allow property owners/submitters to edit price, pause, resume, or mark sold/rented
--    (while keeping is_verified strictly controlled by Admin/Staff)
drop policy if exists "properties_update_owner_or_staff" on public.properties;
create policy "properties_update_owner_or_staff"
  on public.properties for update
  to authenticated
  using (
    (created_by = auth.uid() and status in ('draft', 'submitted', 'correction_required', 'published', 'paused', 'sold', 'rented'))
    or public.is_internal_staff(auth.uid())
  )
  with check (
    (created_by = auth.uid() and status in ('draft', 'submitted', 'correction_required', 'published', 'paused', 'sold', 'rented'))
    or public.is_internal_staff(auth.uid())
  );

-- 2. Allow owners to sync their submission status when pausing/resuming/marking sold/rented
drop policy if exists "property_submissions_update_staff" on public.property_submissions;
create policy "property_submissions_update_owner_or_staff"
  on public.property_submissions for update
  to authenticated
  using (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()))
  with check (submitted_by = auth.uid() or public.is_internal_staff(auth.uid()));

-- 3. Allow internal staff to update site_visits status
drop policy if exists "site_visits_update_staff" on public.site_visits;
create policy "site_visits_update_staff"
  on public.site_visits for update
  to authenticated
  using (public.is_internal_staff(auth.uid()))
  with check (public.is_internal_staff(auth.uid()));
