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

export interface BuilderProjectCandidate {
  id: string;
  project_code: string;
  project_name: string;
  city: string;
  locality: string;
  description: string;
  specifications: Record<string, unknown> | null;
}

export interface BuilderProjectMatch {
  projectId: string;
  projectCode: string;
  projectName: string;
  city: string;
  locality: string;
  startingPrice: number | null;
  unitSummary: string;
  score: number;
}

export function matchBuilderProjects(
  req: MatchableRequirement,
  projects: BuilderProjectCandidate[]
): BuilderProjectMatch[] {
  const reqCity = req.preferred_city.trim().toLowerCase();
  const reqLocality = (req.preferred_locality ?? "").trim().toLowerCase();
  const reqCatWords = req.property_category.replace(/_/g, " ").toLowerCase().split(" ");

  return projects
    .map((proj) => {
      const specs = proj.specifications ?? {};
      const startingRaw =
        Number(specs.starting_price ?? specs.min_price ?? specs.price ?? 0) || null;
      const unitSummary =
        (typeof specs.unit_types === "string" && specs.unit_types) ||
        (typeof specs.configurations === "string" && specs.configurations) ||
        "New Developer Inventory";

      let score = 0;
      if (proj.city.trim().toLowerCase() === reqCity) {
        score += 35;
      }
      if (reqLocality && proj.locality.trim().toLowerCase().includes(reqLocality)) {
        score += 35;
      } else if (proj.city.trim().toLowerCase() === reqCity) {
        score += 10;
      }

      if (startingRaw && req.budget_max > 0) {
        if (startingRaw <= req.budget_max) score += 20;
        else if (startingRaw <= req.budget_max * 1.15) score += 10;
      } else {
        score += 10;
      }

      const haystack = `${proj.description} ${unitSummary}`.toLowerCase();
      if (reqCatWords.some((w) => w.length > 2 && haystack.includes(w))) {
        score += 10;
      }

      return {
        projectId: proj.id,
        projectCode: proj.project_code,
        projectName: proj.project_name,
        city: proj.city,
        locality: proj.locality,
        startingPrice: startingRaw,
        unitSummary,
        score,
      };
    })
    .filter((m) => m.score >= 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}
