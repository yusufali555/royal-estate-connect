import React from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";

export default function RentPage() {
  return (
    <PublicListingsBrowser
      title="Rent Properties"
      description="Browse verified residential and commercial rental properties with centrally coordinated site visits."
      intent="rent"
    />
  );
}
