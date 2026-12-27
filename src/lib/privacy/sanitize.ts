/**
 * Explicit column projection for public property queries.
 * NEVER select or join property_private_details or property_documents in public queries.
 */
export const PUBLIC_PROPERTY_SELECT = `
  id,
  public_listing_id,
  category,
  intent,
  title,
  description,
  asking_price,
  is_negotiable,
  bedrooms,
  bathrooms,
  balconies,
  carpet_area_sqft,
  built_up_area_sqft,
  plot_area_sq_yd,
  furnishing,
  floor_number,
  total_floors,
  parking_spaces,
  age_of_property,
  availability,
  country,
  state,
  city,
  locality,
  approx_lat,
  approx_lng,
  status,
  is_verified,
  is_featured,
  published_at,
  created_at
` as const;

/**
 * Rounds exact GPS coordinates to 2 decimal places (~1.1 km) for public map circles.
 */
export function toApproxCoordinate(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  return Math.round(value * 100) / 100;
}
