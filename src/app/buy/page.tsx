import React from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";

export default function BuyPage() {
  return (
    <PublicListingsBrowser
      title="Buy Properties"
      description="Explore admin-approved apartments, independent houses, villas, and plots for sale with full owner privacy."
      intent="sale"
    />
  );
}
