import React, { Suspense } from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";
import { LoadingState } from "@/components/ui/States";

async function SearchResultsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;

  const intent =
    category === "buy" ? "sale" : category === "rent" ? "rent" : undefined;
  const categories =
    category === "commercial"
      ? ["commercial_office", "shop", "warehouse", "industrial_property"]
      : category === "land"
        ? ["plot", "agricultural_land"]
        : category === "projects"
          ? ["new_builder_project"]
          : undefined;

  return (
    <PublicListingsBrowser
      title={q ? `Search Results for "${q}"` : "Search Properties"}
      description="Showing admin-approved listings matching your general locality or category filter."
      intent={intent}
      categories={categories}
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
