import React from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";

export default function LandPlotsPage() {
  return (
    <PublicListingsBrowser
      title="Land & Plots"
      description="Browse residential plots and agricultural land parcels vetted by our central team."
      categories={["plot", "agricultural_land"]}
    />
  );
}
