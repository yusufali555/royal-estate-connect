export interface SeoLocality {
  slug: string;
  name: string;
  city: string;
  headline: string;
  description: string;
  highlights: string[];
}

export const SEO_LOCALITIES: SeoLocality[] = [
  {
    slug: "juhapura",
    name: "Juhapura",
    city: "Ahmedabad",
    headline: "Verified Flats, Houses & Shops in Juhapura, Ahmedabad",
    description:
      "Browse privacy-protected residential apartments, independent houses, and commercial shops for sale or rent in Juhapura, Ahmedabad with 0% seller brokerage.",
    highlights: ["2 & 3 BHK Family Flats", "Main-Road Shops", "Zero Spam Calls"],
  },
  {
    slug: "sarkhej",
    name: "Sarkhej",
    city: "Ahmedabad",
    headline: "Commercial Offices, Plots & Homes in Sarkhej, Ahmedabad",
    description:
      "Explore verified properties for buy and rent in Sarkhej and Sarkhej-Sanand Corridor, Ahmedabad — warehouses, showrooms, plots, and apartments.",
    highlights: ["Commercial Showrooms", "Residential Plots", "50% Tenant Offer (<= ₹8k)"],
  },
  {
    slug: "makarba",
    name: "Makarba",
    city: "Ahmedabad",
    headline: "Apartments, Offices & Projects in Makarba, Ahmedabad",
    description:
      "Find verified residential flats and commercial office spaces near Makarba and Corporate Road, Ahmedabad with admin-screened enquiries.",
    highlights: ["Corporate Offices", "Modern Apartments", "Admin Verified"],
  },
  {
    slug: "vejalpur",
    name: "Vejalpur",
    city: "Ahmedabad",
    headline: "Flats & Rental Homes in Vejalpur, Ahmedabad",
    description:
      "Discover verified apartments, tenements, and rental flats in Vejalpur, Ahmedabad — post your requirement free for instant matching.",
    highlights: ["Family Apartments", "Pocket-Friendly Rentals", "Free Requirement Match"],
  },
  {
    slug: "sg-highway",
    name: "SG Highway",
    city: "Ahmedabad",
    headline: "Commercial Towers & Luxury Homes on SG Highway, Ahmedabad",
    description:
      "Explore premium offices, showrooms, and residential projects along SG Highway, Ahmedabad with full privacy protection.",
    highlights: ["IT & Corporate Offices", "Showroom Frontage", "Builder Projects"],
  },
  {
    slug: "bopal",
    name: "Bopal",
    city: "Ahmedabad",
    headline: "Villas, 3 BHK Flats & Plots in Bopal, Ahmedabad",
    description:
      "Search verified apartments, villas, and residential plots in Bopal and South Bopal, Ahmedabad with direct admin-managed site visits.",
    highlights: ["3 BHK & Villas", "Gated Societies", "Verified Listings"],
  },
];

export function getLocalityBySlug(slug: string): SeoLocality | undefined {
  return SEO_LOCALITIES.find((l) => l.slug === slug.toLowerCase());
}
