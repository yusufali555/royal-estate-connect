import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Factory,
  Handshake,
  Home,
  KeyRound,
  Landmark,
  Lock,
  MapPin,
  Store,
  Trees,
  Users,
  Warehouse,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_LABELS, formatPrice, FURNISHING_LABELS } from "@/lib/format/currency";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import type { PublicProperty } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { T } from "@/components/i18n/LanguageProvider";
import { HomeSearchForm } from "@/components/home/HomeSearchForm";
import { HomepageBannerSlider } from "@/components/home/HomepageBannerSlider";
import { SharePropertyButton } from "@/components/properties/SharePropertyButton";
import {
  DEFAULT_HOMEPAGE_BANNERS,
  type HomepageBannerSettings,
} from "@/config/banners";

export const revalidate = 60;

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

export default async function HomePage() {
  const supabase = await createClient();
  const [{ data: liveData }, bannerRes] = supabase
    ? await Promise.all([
        supabase
          .from("properties")
          .select(PUBLIC_PROPERTY_SELECT)
          .eq("status", "published")
          .is("deleted_at", null)
          .order("published_at", { ascending: false })
          .limit(6),
        supabase
          .from("platform_settings")
          .select("value")
          .eq("key", "homepage_banners")
          .maybeSingle(),
      ])
    : [{ data: [] }, { data: null }];

  const bannerVal =
    (bannerRes.data?.value as Partial<HomepageBannerSettings> | null) ?? null;
  const bannerSettings: HomepageBannerSettings =
    bannerVal && Array.isArray(bannerVal.slides)
      ? {
          enabled:
            typeof bannerVal.enabled === "boolean" ? bannerVal.enabled : true,
          slides: bannerVal.slides,
        }
      : DEFAULT_HOMEPAGE_BANNERS;

  const liveListings = (liveData ?? []) as PublicProperty[];
  const livePropertyIds = liveListings.map((l) => l.id);
  const { data: homeMediaRows } =
    supabase && livePropertyIds.length > 0
      ? await supabase
          .from("property_media")
          .select("property_id, public_url")
          .in("property_id", livePropertyIds)
          .eq("media_type", "photo")
          .order("sort_order", { ascending: true })
      : { data: [] };

  const homeCoverMap = new Map<string, string>();
  for (const m of homeMediaRows ?? []) {
    if (m.public_url && !homeCoverMap.has(m.property_id)) {
      homeCoverMap.set(m.property_id, m.public_url);
    }
  }

  return (
    <div>
      {/* 0. Mobile-First 16:9 Sliding Spotlight / Ad Banner */}
      {bannerSettings.enabled && (
        <HomepageBannerSlider slides={bannerSettings.slides} />
      )}

      {/* 1. Featured Listings (Top of Homepage) */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              <T k="home.featuredEyebrow" />
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              <T k="home.featuredTitle" />
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {liveListings.length > 0 ? (
                <T k="home.featuredLiveDesc" />
              ) : (
                <T k="home.featuredSampleDesc" />
              )}
            </p>
          </div>
          <Link href="/buy" className="text-sm font-semibold text-slate-900 hover:underline">
            <T k="home.viewAll" /> &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {liveListings.length > 0
            ? liveListings.map((item) => {
                const coverUrl = homeCoverMap.get(item.id);
                return (
                <Card key={item.id} className="overflow-hidden transition hover:shadow-md">
                  <Link
                    href={`/properties/${item.id}`}
                    className="relative flex h-44 flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 text-white"
                  >
                    {coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverUrl}
                        alt={item.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    {coverUrl && (
                      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-transparent to-slate-950/35" />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <Badge
                        variant="bronze"
                        className="border-white/15 bg-slate-950/70 text-[#E5C99B]"
                      >
                        {item.public_listing_id}
                      </Badge>
                      <Badge variant={item.is_verified ? "success" : "neutral"}>
                        {item.is_verified ? "Admin Verified" : "Published"}
                      </Badge>
                    </div>
                    {!coverUrl && (
                      <div className="relative z-10 flex items-center gap-2 text-xs text-slate-300">
                        <Building2 className="h-4 w-4 text-[#9A7B4F]" />
                        <span><T k="home.watermarkedSlot" /></span>
                      </div>
                    )}
                  </Link>
                  <CardContent className="space-y-2.5 pt-5">
                    <p className="text-xs font-medium text-[#9A7B4F]">
                      {item.intent === "rent" ? "Rent" : "Buy"} &bull;{" "}
                      {CATEGORY_LABELS[item.category]}
                    </p>
                    <h3 className="line-clamp-1 text-lg font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {item.locality}, {item.city}
                    </p>
                    <p className="text-xl font-bold text-slate-900">
                      {formatPrice(item.asking_price)}
                      {item.intent === "rent" ? " / month" : ""}
                    </p>
                    <p className="text-xs text-slate-600">
                      {[
                        item.bedrooms ? `${item.bedrooms} Beds` : null,
                        item.bathrooms ? `${item.bathrooms} Baths` : null,
                        item.carpet_area_sqft ? `${item.carpet_area_sqft} sq.ft.` : null,
                        item.plot_area_sq_yd ? `${item.plot_area_sq_yd} sq.yd.` : null,
                      ]
                        .filter(Boolean)
                        .join(" • ") || item.availability}
                    </p>
                    {item.furnishing && (
                      <p className="text-xs text-slate-500">
                        {FURNISHING_LABELS[item.furnishing]} &bull; {item.availability}
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-2">
                      <Link
                        href={`/properties/${item.id}`}
                        className="inline-flex flex-1 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <T k="home.viewPropertyDetails" />
                      </Link>
                      <SharePropertyButton
                        propertyId={item.id}
                        title={item.title}
                        locality={`${item.locality}, ${item.city}`}
                        priceText={`${formatPrice(item.asking_price)}${item.intent === "rent" ? " / month" : ""}`}
                        compact
                      />
                    </div>
                  </CardContent>
                </Card>
                );
              })
            : SAMPLE_LISTING_PREVIEWS.map((item) => (
                <Card key={item.id} className="overflow-hidden transition hover:shadow-md">
                  <div className="relative flex h-40 flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="bronze"
                        className="border-white/15 bg-white/10 text-[#E5C99B]"
                      >
                        {item.id}
                      </Badge>
                      <Badge variant="success">Verified Layout</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <Building2 className="h-4 w-4 text-[#9A7B4F]" />
                      <span><T k="home.watermarkedSlot" /></span>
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
                        <T k="home.browseApproved" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>

        {/* 30-Second Requirement & Free Listing Strip */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#9A7B4F]/30 bg-gradient-to-r from-[#0F172A] via-[#16213A] to-[#1E293B] p-5 text-white shadow-md sm:flex-row sm:items-center sm:px-7">
          <div className="space-y-1">
            <span className="inline-block rounded-full border border-[#E5C99B]/40 bg-[#9A7B4F]/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F4DFB8]">
              Free Smart Match • 30 Seconds
            </span>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Can&apos;t find your exact match? Post your requirement free.
            </h2>
            <p className="text-xs text-slate-300">
              Share your budget and preferred locality once — our team &amp; matching engine bring verified options to you with zero spam calls.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/dashboard/requirements"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#9A7B4F] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#82663F]"
            >
              Post Requirement Free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/dashboard/properties/submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              List Property (0% Brokerage)
            </Link>
          </div>
        </div>
      </section>

      {/* 3. REX Branding Strip */}
      <section className="border-y border-slate-200 bg-[#FAF9F6]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-3.5 text-xs sm:px-6 lg:px-8">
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
              <strong className="font-serif text-[#9A7B4F]">R</strong> &middot;{" "}
              <T k="rex.royal" />
            </span>
            <span className="hidden text-slate-300 sm:inline">|</span>
            <span>
              <strong className="font-serif text-[#9A7B4F]">E</strong> &middot;{" "}
              <T k="rex.estate" />
            </span>
            <span className="hidden text-slate-300 sm:inline">|</span>
            <span>
              <strong className="font-serif text-[#9A7B4F]">X</strong> &middot;{" "}
              <T k="rex.x" />
            </span>
          </div>
        </div>
      </section>

      {/* 4. Explore Property Search Bar */}
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              <T k="home.searchEyebrow" />
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              <T k="home.searchHeading" />
            </h2>
          </div>

          <HomeSearchForm />

          {/* Quick Locality Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              <T k="home.quickSearch" />
            </span>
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
              <T k="home.allAhmedabad" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Explore Verified Property Segments */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
              <T k="home.segmentsEyebrow" />
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              <T k="home.segmentsTitle" />
            </h2>
          </div>
          <Link href="/search" className="text-xs font-semibold text-slate-700 hover:underline">
            <T k="home.browseAll" /> &rarr;
          </Link>
        </div>

        {/* Primary Intent Row */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: KeyRound,
              titleKey: "home.forSale" as const,
              descKey: "home.forSaleDesc" as const,
              href: "/buy",
            },
            {
              icon: Home,
              titleKey: "home.forRent" as const,
              descKey: "home.forRentDesc" as const,
              href: "/rent",
            },
            {
              icon: Landmark,
              titleKey: "home.newProjects" as const,
              descKey: "home.newProjectsDesc" as const,
              href: "/projects",
            },
          ].map((cat) => (
            <Link key={cat.titleKey} href={cat.href} className="group">
              <Card className="h-full transition duration-150 group-hover:border-slate-400 group-hover:shadow-md">
                <CardContent className="flex items-start justify-between gap-4 pt-6">
                  <div className="space-y-2">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <cat.icon className="h-4 w-4 text-[#D6B88C]" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 group-hover:text-[#9A7B4F]">
                      <T k={cat.titleKey} />
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-500">
                      <T k={cat.descKey} />
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-900" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Detailed Property Type Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              icon: Home,
              labelKey: "home.residential" as const,
              subKey: "home.residentialSub" as const,
              href: "/search?category=residential",
            },
            {
              icon: Trees,
              labelKey: "home.landPlots" as const,
              subKey: "home.landPlotsSub" as const,
              href: "/land-plots",
            },
            {
              icon: Store,
              labelKey: "home.shopsRetail" as const,
              subKey: "home.shopsRetailSub" as const,
              href: "/search?category=shops",
            },
            {
              icon: Briefcase,
              labelKey: "home.offices" as const,
              subKey: "home.officesSub" as const,
              href: "/search?category=offices",
            },
            {
              icon: Warehouse,
              labelKey: "home.warehouses" as const,
              subKey: "home.warehousesSub" as const,
              href: "/search?category=warehouses",
            },
            {
              icon: Factory,
              labelKey: "home.industrial" as const,
              subKey: "home.industrialSub" as const,
              href: "/commercial",
            },
          ].map((item) => (
            <Link
              key={item.labelKey}
              href={item.href}
              className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-400 hover:shadow-sm"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-800 transition group-hover:bg-slate-900 group-hover:text-white">
                <item.icon className="h-4 w-4" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                <T k={item.labelKey} />
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                <T k={item.subKey} />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Independent Broker & Channel Partner Tabs */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="rounded-2xl border border-[#0F172A] bg-[#0F172A] p-6 text-white shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                  <Handshake className="h-5 w-5 text-[#E5C99B]" />
                </div>
                <span className="rounded-full border border-[#E5C99B]/30 bg-white/10 px-3 py-1 text-xs font-semibold text-[#E5C99B]">
                  <T k="home.brokerBadge" />
                </span>
              </div>
              <h2 className="text-xl font-bold text-white">
                <T k="home.brokerNetwork" />
              </h2>
              <p className="text-sm leading-relaxed text-slate-200">
                <T k="home.brokerDesc" />
              </p>
              <Link
                href="/register?role=broker"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5C99B] hover:underline"
              >
                <T k="home.joinBroker" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                  <Building2 className="h-5 w-5 text-slate-900" />
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <T k="home.cpBadge" />
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                <T k="home.cpHub" />
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                <T k="home.cpDesc" />
              </p>
              <Link
                href="/register?role=channel_partner"
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 hover:underline"
              >
                <T k="home.becomeCp" /> <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 7. Why Royal Estate Connect & 8. List Property / Submit Requirement */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900">
            <T k="home.whyTitle" />
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            <T k="home.whySubtitle" />
          </p>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: Lock,
              titleKey: "home.why1Title" as const,
              descKey: "home.why1Desc" as const,
            },
            {
              icon: CheckCircle2,
              titleKey: "home.why2Title" as const,
              descKey: "home.why2Desc" as const,
            },
            {
              icon: Users,
              titleKey: "home.why3Title" as const,
              descKey: "home.why3Desc" as const,
            },
          ].map((feat) => (
            <Card key={feat.titleKey}>
              <CardContent className="space-y-2.5 pt-6">
                <feat.icon className="h-5 w-5 text-[#9A7B4F]" />
                <h3 className="text-base font-semibold text-slate-900">
                  <T k={feat.titleKey} />
                </h3>
                <p className="text-sm text-slate-600">
                  <T k={feat.descKey} />
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 8. Have Property to List & Submit Buyer/Tenant Requirement */}
        <div className="mt-12 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-900">
              <T k="home.ctaListTitle" />
            </h3>
            <p className="text-sm text-slate-600">
              <T k="home.ctaListDesc" />
            </p>
            <Link
              href="/register?role=owner"
              className="mt-2 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <T k="home.ctaListBtn" />
            </Link>
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
            <h3 className="text-lg font-bold text-slate-900">
              <T k="home.ctaReqTitle" />
            </h3>
            <p className="text-sm text-slate-600">
              <T k="home.ctaReqDesc" />
            </p>
            <Link
              href="/register?role=buyer"
              className="mt-2 inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50"
            >
              <T k="home.ctaReqBtn" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
