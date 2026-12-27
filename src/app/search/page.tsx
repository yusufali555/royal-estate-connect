import React, { Suspense } from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";
import { LoadingState } from "@/components/ui/States";

const CATEGORY_MAP: Record<
  string,
  { title: string; intent?: "sale" | "rent"; categories?: string[] }
> = {
  buy: { title: "Properties For Sale", intent: "sale" },
  rent: { title: "Properties For Rent", intent: "rent" },
  residential: {
    title: "Residential Properties",
    categories: ["residential_apartment", "independent_house", "villa"],
  },
  commercial: {
    title: "Commercial Properties",
    categories: ["commercial_office", "shop", "warehouse", "industrial_property"],
  },
  offices: {
    title: "Commercial Offices",
    categories: ["commercial_office"],
  },
  shops: {
    title: "Shops & Retail Showrooms",
    categories: ["shop"],
  },
  warehouses: {
    title: "Warehouses & Industrial Properties",
    categories: ["warehouse", "industrial_property"],
  },
  land: {
    title: "Land & Plots",
    categories: ["plot", "agricultural_land"],
  },
  projects: {
    title: "New Builder Projects",
    categories: ["new_builder_project"],
  },
};

async function SearchResultsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;
  const config = category ? CATEGORY_MAP[category] : undefined;

  const title = q
    ? `${config?.title || "Search Results"} in "${q}"`
    : config?.title || "Search Properties";

  return (
    <PublicListingsBrowser
      title={title}
      description="Showing admin-approved listings matching your selected category or general locality."
      intent={config?.intent}
      categories={config?.categories}
      searchQuery={q}
    />
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState message="Searching approved properties..." />}>
      <SearchResultsContent searchParams={searchParams} />
    </Suspense>
  );
}
