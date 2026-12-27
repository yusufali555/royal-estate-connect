import React from "react";
import { PublicListingsBrowser } from "@/components/marketplace/PublicListingsBrowser";

export default function ProjectsPage() {
  return (
    <PublicListingsBrowser
      title="New Builder Projects"
      description="Explore RERA-verified developer projects and approved inventory."
      categories={["new_builder_project"]}
    />
  );
}
