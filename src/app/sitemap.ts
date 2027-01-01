import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";
import { SEO_LOCALITIES } from "@/config/localities";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = brandConfig.siteUrl.replace(/\/$/, "");
  const staticPaths = [
    "",
    "/buy",
    "/rent",
    "/commercial",
    "/land-plots",
    "/projects",
    "/how-it-works",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ];

  const localityEntries = SEO_LOCALITIES.map((loc) => ({
    url: `${baseUrl}/areas/${loc.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.85,
  }));

  return [
    ...staticPaths.map((p) => ({
      url: `${baseUrl}${p}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: p === "" ? 1.0 : 0.8,
    })),
    ...localityEntries,
  ];
}
