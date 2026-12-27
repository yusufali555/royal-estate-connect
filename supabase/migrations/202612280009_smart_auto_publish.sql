-- ============================================================================
-- PHASE 6D: SMART AUTO-PUBLISH FOR CLEAN LISTINGS (UNVERIFIED UNTIL CHECKED)
-- ============================================================================
-- Allows authenticated users to auto-publish clean listings with
-- is_verified = false ONLY. Granting is_verified = true remains strictly
-- restricted to Admin / Internal Staff.
-- ============================================================================

drop policy if exists "properties_insert_authenticated" on public.properties;
create policy "properties_insert_authenticated"
  on public.properties for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and is_verified = false
    and status in ('draft', 'submitted', 'published')
  );
