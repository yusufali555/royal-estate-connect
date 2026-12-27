import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculatePropertyMatchScore } from "../src/lib/matching/scoreEngine.ts";
import type { PublicProperty } from "../src/types/database.ts";

const sampleProperty: PublicProperty = {
  id: "prop-1",
  public_listing_id: "PC-PUB-1001",
  category: "residential_apartment",
  intent: "sale",
  title: "3BHK in Andheri West",
  description: "Spacious apartment",
  asking_price: 14500000,
  is_negotiable: true,
  bedrooms: 3,
  bathrooms: 2,
  balconies: 1,
  carpet_area_sqft: 1450,
  built_up_area_sqft: 1700,
  plot_area_sq_yd: null,
  furnishing: "semi_furnished",
  floor_number: 5,
  total_floors: 12,
  parking_spaces: 1,
  age_of_property: "2 years",
  availability: "Ready to Move",
  country: "India",
  state: "Maharashtra",
  city: "Mumbai",
  locality: "Andheri West",
  approx_lat: 19.14,
  approx_lng: 72.83,
  status: "published",
  is_verified: true,
  is_featured: false,
  published_at: "2026-12-27T00:00:00Z",
  created_at: "2026-12-27T00:00:00Z",
};

describe("Requirement Matching Engine", () => {
  it("scores 100/100 on an exact match", () => {
    const res = calculatePropertyMatchScore(
      {
        preferred_city: "Mumbai",
        preferred_locality: "Andheri West",
        budget_min: 10000000,
        budget_max: 15000000,
        property_category: "residential_apartment",
        bedrooms: 3,
        min_area_sqft: 1200,
        furnishing: "semi_furnished",
      },
      sampleProperty
    );
    assert.equal(res.score, 100);
  });

  it("scores lower when city and category do not match", () => {
    const res = calculatePropertyMatchScore(
      {
        preferred_city: "Pune",
        preferred_locality: "Baner",
        budget_min: null,
        budget_max: 10000000,
        property_category: "commercial_office",
        bedrooms: null,
        min_area_sqft: null,
        furnishing: null,
      },
      sampleProperty
    );
    assert.ok(res.score < 30);
  });
});
