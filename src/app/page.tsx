import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Factory,
  Handshake,
  Home,
  KeyRound,
  Landmark,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Trees,
  Users,
  Warehouse,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

const AHMEDABAD_LOCALITIES = [
  {
    city: "Ahmedabad",
    locality: "Juhapura",
    count: "Residential Apartments, Family Homes & Retail",
    launchFocus: true,
  },
  {
    city: "Ahmedabad",
    locality: "Sarkhej",
    count: "Plots, Villas, Warehouses & Commercial",
    launchFocus: true,
  },
  {
    city: "Ahmedabad",
    locality: "Makarba",
    count: "Corporate Offices & Luxury Residences",
    launchFocus: false,
  },
  {
    city: "Ahmedabad",
    locality: "Vejalpur",
    count: "Established Residential & Mixed-Use",
    launchFocus: false,
  },
  {
    city: "Ahmedabad",
    locality: "SG Highway",
    count: "Grade-A Commercial & Builder Projects",
    launchFocus: false,
  },
  {
    city: "Ahmedabad",
    locality: "Bopal",
    count: "Gated Townships & Residential Plots",
    launchFocus: false,
  },
];

const QUICK_LOCALITY_CHIPS = [
  "Juhapura",
  "Sarkhej",
  "Makarba",
  "Vejalpur",
  "SG Highway",
  "Bopal",
];

const SAMPLE_LISTING_PREVIEWS = [
  {
    id: "PC-PUB-1042",
    title: "Spacious 3BHK Family Apartment",
    category: "Buy • Residential Apartment",
    locality: "Juhapura, Ahmedabad",
    price: "₹68 Lakh",
    specs: "3 Beds • 2 Baths • 1,420 sq.ft.",
    meta: "Semi-furnished • Covered Parking • Ready to Move",
  },
  {
    id: "PC-PUB-1089",
    title: "Commercial Showroom & Office Floor",
    category: "Rent • Commercial Office",
    locality: "Sarkhej, Ahmedabad",
    price: "₹85,000 / month",
    specs: "2,100 sq.ft. • Main Road Frontage",
    meta: "Semi-furnished • 3 Dedicated Parking",
  },
  {
    id: "PC-PUB-1124",
    title: "Corner Residential Villa Plot",
    category: "Buy • Land & Plots",
    locality: "Sarkhej–Sanand Corridor, Ahmedabad",
    price: "₹1.35 Crore",
    specs: "320 sq.yd. • East Facing",
    meta: "Gated layout • Verified listing format",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Editorial Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-[#FAF9F6] to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="bronze">
                  <MapPin className="h-3.5 w-3.5" />
                  Ahmedabad, Gujarat
                </Badge>
                <Badge variant="neutral">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                  Zero Public Contact Leakage
                </Badge>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Verified real estate discovery, governed with total privacy.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Serving <span className="font-semibold text-slate-900">Ahmedabad &amp; Gujarat</span>{" "}
                with centrally verified residential, commercial, and land listings. Browse
                approved homes, commercial spaces, and plots without spam calls or
                unverified brokers.
              </p>
            </div>

            {/* Institutional Trust Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
                  How {brandConfig.name} Protects You
                </p>
                <div className="mt-4 space-y-4">
                  {[
                    {
                      icon: Lock,
                      title: "Private Owner & Broker Identity",
                      desc: "Phone numbers, exact addresses, and documents stay hidden behind Admin verification.",
                    },
                    {
                      icon: CheckCircle2,
                      title: "Every Listing Admin-Reviewed",
                      desc: "Automated checks block contact leakage before any property goes live.",
                    },
                    {
                      icon: Handshake,
                      title: "Structured Brokerage Network",
                      desc: "Verified brokers and channel partners collaborate via documented Deal IDs.",
                    },
                  ].map((item) => (
                    <div key={item.title} className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
                        <item.icon className="h-4 w-4 text-[#D6B88C]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                        <p className="text-xs leading-relaxed text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <form
            action="/search"
            method="GET"
            className="mt-10 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:grid-cols-12"
          >
            <div className="sm:col-span-3">
              <label htmlFor="category" className="sr-only">
                Category
              </label>
              <select
                id="category"
                name="category"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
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
                Locality or City
              </label>
              <MapPin className="pointer-events-none absolute left-3.5 top-4 h-4 w-4 text-[#9A7B4F]" />
              <input
                id="q"
                name="q"
                type="text"
                placeholder="Search locality or city (e.g., Juhapura, Sarkhej, Ahmedabad)"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
              >
                <Search className="h-4 w-4" />
                Explore Properties
              </button>
            </div>
          </form>

          {/* 1-Tap Ahmedabad Locality Quick Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Quick search:</span>
            {QUICK_LOCALITY_CHIPS.map((loc) => (
              <Link
                key={loc}
                href={`/search?q=${encodeURIComponent(loc)}`}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
              >
                {loc}
              </Link>
            ))}
            <Link
              href="/search?q=Ahmedabad"
              className="rounded-full border border-[#9A7B4F]/40 bg-[#9A7B4F]/10 px-3 py-1 text-xs font-semibold text-[#7D613B] hover:bg-[#9A7B4F]/15"
            >
              All Ahmedabad
            </Link>
          </div>

          {/* Primary Homepage Actions */}
          <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-200/80 pt-6">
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

      {/* Slim 1-Row REX Meaning Strip */}
      <section className="border-b border-slate-200 bg-[#FAF9F6]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-3 text-xs sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 font-semibold text-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/app-icon.png"
              alt={brandConfig.shortName}
              className="h-5 w-5 rounded-md object-cover"
            />
            <span className="tracking-wider">{brandConfig.shortName}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-slate-700">
            <span>
              <strong className="font-serif text-[#9A7B4F]">R</strong> · Royal
            </span>
            <span className="text-slate-300">|</span>
            <span>
              <strong className="font-serif text-[#9A7B4F]">E</strong> · Estate
            </span>
            <span className="text-slate-300">|</span>
            <span>
              <strong className="font-serif text-[#9A7B4F]">X</strong> · Exchange,
              Connections &amp; Opportunities
            </span>
          </div>
        </div>
      </section>

      {/* Categories: For Sale, Rent, Residential, Land, Shops, Warehouses, etc. */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              Browse by Category
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Explore Verified Property Segments
            </h2>
          </div>
          <Link href="/search" className="text-xs font-semibold text-slate-700 hover:underline">
            Browse all listings &rarr;
          </Link>
        </div>

        {/* Primary Intent Row */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: KeyRound,
              title: "For Sale",
              desc: "Apartments, independent houses, villas, commercial units, and clear-title plots.",
              href: "/buy",
            },
            {
              icon: Home,
              title: "For Rent",
              desc: "Residential homes, offices, shops, and warehouses with centrally coordinated visits.",
              href: "/rent",
            },
            {
              icon: Landmark,
              title: "New Projects",
              desc: "RERA-verified developer launches and approved builder inventory.",
              href: "/projects",
            },
          ].map((cat) => (
            <Link key={cat.title} href={cat.href} className="group">
              <Card className="h-full transition duration-150 group-hover:border-slate-400 group-hover:shadow-md">
                <CardContent className="flex items-start justify-between gap-4 pt-6">
                  <div className="space-y-2">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <cat.icon className="h-4 w-4 text-[#D6B88C]" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 group-hover:text-[#9A7B4F]">
                      {cat.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-500">
                      {cat.desc}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-900 mt-1" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Detailed Property Type Grid */}
        <div className="mt-5 grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              icon: Home,
              label: "Residential",
              sub: "Flats, Houses & Villas",
              href: "/search?category=residential",
            },
            {
              icon: Trees,
              label: "Land & Plots",
              sub: "NA Plots & Open Land",
              href: "/land-plots",
            },
            {
              icon: Store,
              label: "Shops & Retail",
              sub: "Showrooms & High-Street",
              href: "/search?category=shops",
            },
            {
              icon: Briefcase,
              label: "Offices",
              sub: "Corporate & Commercial",
              href: "/search?category=offices",
            },
            {
              icon: Warehouse,
              label: "Warehouses",
              sub: "Godowns & Logistics",
              href: "/search?category=warehouses",
            },
            {
              icon: Factory,
              label: "Industrial",
              sub: "Sheds & Industrial Plots",
              href: "/commercial",
            },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-400 hover:shadow-sm"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-800 transition group-hover:bg-slate-900 group-hover:text-white">
                <item.icon className="h-4 w-4" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">{item.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{item.sub}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Latest Approved Listings Preview */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              Privacy-Protected Showcase
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Featured Ahmedabad Listings Preview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Sample public-safe cards showing how Juhapura &amp; Sarkhej listings appear once approved in Admin.
            </p>
          </div>
          <Link href="/buy" className="text-sm font-semibold text-slate-900 hover:underline">
            View live approved properties &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {SAMPLE_LISTING_PREVIEWS.map((item) => (
            <Card key={item.id} className="overflow-hidden transition hover:shadow-md">
              <div className="relative flex h-44 flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="bronze" className="bg-white/10 text-[#E5C99B] border-white/15">
                    {item.id}
                  </Badge>
                  <Badge variant="success">Verified Layout</Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Building2 className="h-4 w-4 text-[#9A7B4F]" />
                  <span>Watermarked Photography Slot</span>
                </div>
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
                    href="/buy"
                    className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Browse Approved Listings
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Ahmedabad Launch Corridors & Popular Localities */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              <Compass className="h-3.5 w-3.5" />
              Ahmedabad, Gujarat
            </div>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Launch Focus &amp; Active Localities
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Starting with priority verification in Juhapura &amp; Sarkhej, while welcoming
              listings and buyers across all of Ahmedabad and Gujarat.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {AHMEDABAD_LOCALITIES.map((loc) => (
            <Link
              key={loc.locality}
              href={`/search?q=${encodeURIComponent(loc.locality)}`}
              className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 transition hover:border-slate-400 hover:shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {loc.locality}, {loc.city}
                  </p>
                  {loc.launchFocus && (
                    <Badge variant="bronze">
                      <Sparkles className="h-3 w-3" />
                      Launch Focus
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500">{loc.count}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-900" />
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
                <Handshake className="h-5 w-5 text-[#D6B88C]" />
              </div>
              <h2 className="text-xl font-bold">Partnership Deals Marketplace</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Verified independent brokers in Ahmedabad and across Gujarat collaborate
                securely on shared inventory and buyer mandates with documented brokerage
                splits, Deal IDs, and protected client identities.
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
              Have a property to sell or lease in Ahmedabad?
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
              Looking for a property in Juhapura, Sarkhej, or Gujarat?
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
