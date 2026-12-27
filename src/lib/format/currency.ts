import type { FurnishingStatus, PropertyCategory } from "@/types/database";

export function formatPrice(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2).replace(/\.00$/, "")} Crore`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2).replace(/\.00$/, "")} Lakh`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export const CATEGORY_LABELS: Record<PropertyCategory, string> = {
  residential_apartment: "Residential Apartment",
  independent_house: "Independent House",
  villa: "Villa",
  plot: "Plot",
  agricultural_land: "Agricultural Land",
  commercial_office: "Commercial Office",
  shop: "Shop / Retail",
  warehouse: "Warehouse",
  industrial_property: "Industrial Property",
  new_builder_project: "New Builder Project",
  other: "Other",
};

export const FURNISHING_LABELS: Record<FurnishingStatus, string> = {
  unfurnished: "Unfurnished",
  semi_furnished: "Semi-furnished",
  fully_furnished: "Fully furnished",
};
