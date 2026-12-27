import type { PropertyCategory, PublicProperty } from "@/types/database";

export interface MatchableRequirement {
  preferred_city: string;
  preferred_locality: string | null;
  budget_min: number | null;
  budget_max: number;
  property_category: PropertyCategory;
  bedrooms: number | null;
  min_area_sqft: number | null;
  furnishing: string | null;
}

export interface MatchResult {
  propertyId: string;
  publicListingId: string;
  title: string;
  city: string;
  locality: string;
  askingPrice: number;
  score: number;
  breakdown: {
    location: number;
    budget: number;
    category: number;
    bedrooms: number;
    area: number;
    furnishing: number;
  };
}

export function calculatePropertyMatchScore(
  req: MatchableRequirement,
  prop: PublicProperty
): MatchResult {
  // 1. Location (max 30)
  let location = 0;
  const reqCity = req.preferred_city.trim().toLowerCase();
  const propCity = prop.city.trim().toLowerCase();
  if (reqCity === propCity) {
    location += 20;
    if (
      req.preferred_locality &&
      prop.locality.toLowerCase().includes(req.preferred_locality.trim().toLowerCase())
    ) {
      location += 10;
    } else if (!req.preferred_locality) {
      location += 5;
    }
  }

  // 2. Budget (max 25)
  let budget = 0;
  const price = Number(prop.asking_price);
  const minB = req.budget_min ? Number(req.budget_min) : 0;
  const maxB = Number(req.budget_max);
  if (price >= minB && price <= maxB) {
    budget = 25;
  } else if (price <= maxB * 1.15) {
    budget = 14;
  }

  // 3. Category (max 20)
  const category = req.property_category === prop.category ? 20 : 0;

  // 4. Bedrooms (max 10)
  let bedrooms = 0;
  if (req.bedrooms === null) {
    bedrooms = 10;
  } else if (prop.bedrooms !== null) {
    if (prop.bedrooms === req.bedrooms) bedrooms = 10;
    else if (Math.abs(prop.bedrooms - req.bedrooms) === 1) bedrooms = 5;
  }

  // 5. Area (max 10)
  let area = 0;
  if (!req.min_area_sqft) {
    area = 10;
  } else if (prop.carpet_area_sqft && Number(prop.carpet_area_sqft) >= Number(req.min_area_sqft)) {
    area = 10;
  }

  // 6. Furnishing (max 5)
  const furnishing =
    !req.furnishing || req.furnishing === prop.furnishing ? 5 : 0;

  const score = location + budget + category + bedrooms + area + furnishing;

  return {
    propertyId: prop.id,
    publicListingId: prop.public_listing_id,
    title: prop.title,
    city: prop.city,
    locality: prop.locality,
    askingPrice: price,
    score,
    breakdown: { location, budget, category, bedrooms, area, furnishing },
  };
}
