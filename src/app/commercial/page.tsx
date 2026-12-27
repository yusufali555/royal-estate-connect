import React from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";

export default function CommercialPage() {
  return (
    <PublicListingsBrowser
      title="Commercial Properties"
      description="Discover office spaces, retail shops, warehouses, and industrial properties without public contact spam."
      categories={["commercial_office", "shop", "warehouse", "industrial_property"]}
    />
  );
}
