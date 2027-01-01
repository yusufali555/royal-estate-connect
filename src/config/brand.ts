import type { UserRole } from "@/types/database";

export const brandConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Royal Estate Connect",
  shortName: process.env.NEXT_PUBLIC_APP_SHORT_NAME || "REX",
  tagline:
    process.env.NEXT_PUBLIC_APP_TAGLINE ||
    "Connecting Property. Creating Opportunities.",
  primaryRegion: "Ahmedabad, Gujarat",
  launchCorridors: ["Juhapura", "Sarkhej"],
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    "supportroyalestateconnect@gmail.com",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+918200005133",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
} as const;

export const REGISTERABLE_ROLES: {
  value: Exclude<UserRole, "admin" | "staff">;
  label: string;
  description: string;
  requiresApproval: boolean;
}[] = [
  {
    value: "buyer",
    label: "Property Buyer",
    description: "Search verified properties, submit requirements, and request private details.",
    requiresApproval: false,
  },
  {
    value: "tenant",
    label: "Tenant",
    description: "Explore residential or commercial rentals and submit rental requirements.",
    requiresApproval: false,
  },
  {
    value: "owner",
    label: "Property Owner",
    description: "List your property privately with full identity protection and admin-managed enquiries.",
    requiresApproval: false,
  },
  {
    value: "seller",
    label: "Property Seller",
    description: "Submit properties for sale and track verification, enquiries, and deal progress.",
    requiresApproval: false,
  },
  {
    value: "broker",
    label: "Broker / Property Referrer (Earn Side Income)",
    description:
      "No RERA or office required. Anyone with property details can list and earn commission on closed deals.",
    requiresApproval: false,
  },
  {
    value: "channel_partner",
    label: "Channel Partner",
    description: "Access verified builder projects, register leads, and track commissions.",
    requiresApproval: true,
  },
  {
    value: "builder",
    label: "Builder / Developer",
    description: "Publish RERA-verified projects, inventory, and authorized channel partner terms.",
    requiresApproval: true,
  },
];

export const PUBLIC_NAV_LINKS = [
  { href: "/buy", label: "Buy" },
  { href: "/rent", label: "Rent" },
  { href: "/commercial", label: "Commercial" },
  { href: "/land-plots", label: "Land & Plots" },
  { href: "/projects", label: "New Projects" },
  { href: "/how-it-works", label: "How It Works" },
] as const;
