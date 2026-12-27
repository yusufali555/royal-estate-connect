import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Handshake,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

const POPULAR_LOCALITIES = [
  { city: "Mumbai", locality: "Andheri West", count: "Residential & Commercial" },
  { city: "Bengaluru", locality: "Whitefield", count: "Tech Corridor & Villas" },
  { city: "Pune", locality: "Baner", count: "Apartments & Offices" },
  { city: "Hyderabad", locality: "Gachibowli", count: "High-Rise & Plots" },
  { city: "Gurugram", locality: "Golf Course Road", count: "Luxury & Commercial" },
  { city: "Ahmedabad", locality: "SG Highway", count: "Commercial & New Projects" },
];

const SAMPLE_LISTING_PREVIEWS = [
  {
    id: "PC-PUB-1042",
    title: "Premium 3BHK Apartment",
    category: "Buy • Residential Apartment",
    locality: "Andheri West, Mumbai",
    price: "₹1.45 Crore",
    specs: "3 Beds • 2 Baths • 1,450 sq.ft.",
    meta: "Semi-furnished • Parking available",
  },
  {
    id: "PC-PUB-1089",
    title: "Grade-A Commercial Office Floor",
    category: "Rent • Commercial Office",
    locality: "Baner, Pune",
    price: "₹1.85 Lakh / month",
    specs: "2,600 sq.ft. • 4 Cabins • 35 Seats",
    meta: "Fully furnished • 3 Covered Parking",
  },
  {
    id: "PC-PUB-1124",
    title: "Corner Residential Villa Plot",
    category: "Buy • Land & Plots",
    locality: "Whitefield, Bengaluru",
    price: "₹2.10 Crore",
    specs: "2,400 sq.ft. • East Facing",
    meta: "Gated layout • Clear title review",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <Badge variant="bronze">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Listings • Zero Public Contact Leakage
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              A centrally governed real estate marketplace &amp; brokerage network.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
              Explore verified residential, commercial, land, and builder projects without
              spam or unverified contacts. Owners, buyers, brokers, and channel partners
              collaborate through structured, confidential workflows.
            </p>
          </div>

          {/* Search Bar */}
          <form
            action="/search"
            method="GET"
            className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-sm sm:grid-cols-12"
          >
            <div className="sm:col-span-3">
              <label htmlFor="category" className="sr-only">
                Category
              </label>
              <select
                id="category"
                name="category"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                <option value="buy">Buy Property</option>
                <option value="rent">Rent Property</option>
                <option value="commercial">Commercial</option>
                <option value="land">Land &amp; Plots</option>
                <option value="projects">New Projects</option>
              </select>
            </div>
            <div className="relative sm:col-span-6">
              <label htmlFor="q" className="sr-only">
                City or Locality
              </label>
              <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                id="q"
                name="q"
                type="text"
                placeholder="Search by city or general locality (e.g., Andheri West, Whitefield)"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
              >
                <Search className="h-4 w-4" />
                Explore Properties
              </button>
            </div>
          </form>

          {/* Primary Homepage Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/buy"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Explore Properties <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/register?role=owner"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50"
            >
              List Your Property (Free)
            </Link>
            <Link
              href="/register?role=buyer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50"
            >
              Submit Buyer Requirement
            </Link>
            <Link
              href="/register?role=broker"
              className="inline-flex items-center gap-2 rounded-xl border border-[#9A7B4F]/40 bg-[#9A7B4F]/10 px-4 py-2.5 text-xs font-semibold text-[#7D613B] hover:bg-[#9A7B4F]/15"
            >
              Join as Broker
            </Link>
            <Link
              href="/register?role=channel_partner"
              className="inline-flex items-center gap-2 rounded-xl border border-[#9A7B4F]/40 bg-[#9A7B4F]/10 px-4 py-2.5 text-xs font-semibold text-[#7D613B] hover:bg-[#9A7B4F]/15"
            >
              Become a Channel Partner
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Buy Properties",
              desc: "Apartments, independent houses, villas, and verified resale inventory.",
              href: "/buy",
            },
            {
              title: "Rent Properties",
              desc: "Residential and corporate rentals with admin-coordinated visits.",
              href: "/rent",
            },
            {
              title: "Commercial & Land",
              desc: "Offices, retail shops, warehouses, industrial, and land plots.",
              href: "/commercial",
            },
          ].map((cat) => (
            <Link key={cat.title} href={cat.href} className="group">
              <Card className="h-full transition group-hover:border-slate-400">
                <CardContent className="pt-6">
                  <h2 className="text-base font-semibold text-slate-900 group-hover:text-[#9A7B4F]">
                    {cat.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-500">{cat.desc}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Latest Approved Listings Preview */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              Privacy-Protected Showcase
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Featured &amp; Latest Approved Listings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Sample listing layout showing public-safe attributes only (live DB listings activate in Phase 2).
            </p>
          </div>
          <Link href="/buy" className="text-sm font-semibold text-slate-900 hover:underline">
            View all properties &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {SAMPLE_LISTING_PREVIEWS.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="flex h-44 items-end justify-between bg-slate-200/80 p-4">
                <Badge variant="navy">{item.id}</Badge>
                <Badge variant="success">Admin Verified Layout</Badge>
              </div>
              <CardContent className="space-y-2.5 pt-5">
                <p className="text-xs font-medium text-[#9A7B4F]">{item.category}</p>
                <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {item.locality}
                </p>
                <p className="text-xl font-bold text-slate-900">{item.price}</p>
                <p className="text-xs text-slate-600">{item.specs}</p>
                <p className="text-xs text-slate-500">{item.meta}</p>
                <div className="pt-2">
                  <Link
                    href="/contact"
                    className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Request Property Details
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Popular Localities */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold text-slate-900">Popular Localities</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_LOCALITIES.map((loc) => (
            <Link
              key={loc.locality}
              href={`/search?q=${encodeURIComponent(loc.locality)}`}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-slate-400"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {loc.locality}, {loc.city}
                </p>
                <p className="text-xs text-slate-500">{loc.count}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>

      {/* Partnership Marketplace & Channel Partner Hub */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <Card className="bg-slate-900 text-white border-slate-900">
            <CardContent className="space-y-4 pt-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Handshake className="h-5 w-5 text-[#9A7B4F]" />
              </div>
              <h2 className="text-xl font-bold">Partnership Deals Marketplace</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Verified independent brokers collaborate securely on shared inventory and
                buyer mandates with documented brokerage splits, Deal IDs, and protected
                client identities.
              </p>
              <Link
                href="/register?role=broker"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#D6B88C] hover:underline"
              >
                Apply as Independent Broker <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                <Building2 className="h-5 w-5 text-slate-900" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Builder &amp; Channel Partner Hub
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Developers publish RERA-verified projects, approved brochures, and official
                channel partner commission terms. Authorized partners register leads and
                track site visits centrally.
              </p>
              <Link
                href="/register?role=channel_partner"
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 hover:underline"
              >
                Become a Channel Partner <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Why Use This Platform */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900">
            Why {brandConfig.name}?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Built for serious transactions where privacy, verification, and accountability matter.
          </p>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: Lock,
              title: "Strict Identity & Address Privacy",
              desc: "Owner names, phone numbers, exact addresses, and private documents are never exposed to public visitors.",
            },
            {
              icon: CheckCircle2,
              title: "Admin-Verified Listings",
              desc: "Every submission is reviewed before publishing, with automated checks against contact leakage.",
            },
            {
              icon: Users,
              title: "Centralized Deal Governance",
              desc: "Enquiries, buyer matching, site visits, and brokerage agreements are coordinated transparently.",
            },
          ].map((feat) => (
            <Card key={feat.title}>
              <CardContent className="space-y-2.5 pt-6">
                <feat.icon className="h-5 w-5 text-[#9A7B4F]" />
                <h3 className="text-base font-semibold text-slate-900">{feat.title}</h3>
                <p className="text-sm text-slate-600">{feat.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Dual CTA */}
        <div className="mt-12 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-900">
              Have a property to sell or lease?
            </h3>
            <p className="text-sm text-slate-600">
              Submit your property for free. Your contact details stay private while our team qualifies enquiries.
            </p>
            <Link
              href="/register?role=owner"
              className="mt-2 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              List Your Property Free
            </Link>
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
            <h3 className="text-lg font-bold text-slate-900">
              Looking for a specific property?
            </h3>
            <p className="text-sm text-slate-600">
              Share your budget, locality, and specifications to get matched against verified inventory.
            </p>
            <Link
              href="/register?role=buyer"
              className="mt-2 inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50"
            >
              Submit Buyer Requirement
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
