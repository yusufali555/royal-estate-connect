-- ============================================================================
-- PHASE 6B: PROPERTY FORM CUSTOMIZATIONS (PLOT AREA SQ YD / VAR & MAPS LINK)
-- ============================================================================

alter table public.properties
  add column if not exists plot_area_sq_yd numeric(12, 2)
  check (plot_area_sq_yd is null or plot_area_sq_yd > 0);

alter table public.property_private_details
  add column if not exists google_maps_link text;
