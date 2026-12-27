import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brandConfig.name,
    short_name: brandConfig.shortName,
    description: brandConfig.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#f8f9fa",
    theme_color: "#0f172a",
    orientation: "portrait",
    icons: [
      {
        src: "/brand/app-icon.png",
        sizes: "247x248",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
