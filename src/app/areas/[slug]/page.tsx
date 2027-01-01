import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Building2, MapPin, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { getLocalityBySlug, SEO_LOCALITIES } from "@/config/localities";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import { CATEGORY_LABELS, formatPrice, FURNISHING_LABELS } from "@/lib/format/currency";
import type { PublicProperty } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/States";
import { SharePropertyButton } from "@/components/properties/SharePropertyButton";

export const revalidate = 120;

export function generateStaticParams() {
  return SEO_LOCALITIES.map((loc) => ({ slug: loc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const loc = getLocalityBySlug(slug);
  if (!loc) {
    return { title: `Properties | ${brandConfig.name}` };
  }
  return {
    title: `${loc.headline} | ${brandConfig.name}`,
    description: loc.description,
  };
}

export default async function LocalitySeoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const loc = getLocalityBySlug(slug);
  if (!loc) notFound();

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from("properties")
        .select(PUBLIC_PROPERTY_SELECT)
        .eq("status", "published")
        .is("deleted_at", null)
        .ilike("locality", `%${loc.name}%`)
        .order("published_at", { ascending: false })
        .limit(24)
    : { data: [] };

  const listings = (data ?? []) as PublicProperty[];
  const propIds = listings.map((l) => l.id);

  const { data: mediaRows } =
    supabase && propIds.length > 0
      ? await supabase
          .from("property_media")
          .select("property_id, public_url")
          .in("property_id", propIds)
          .eq("media_type", "photo")
          .order("sort_order", { ascending: true })
      : { data: [] };

  const coverMap = new Map<string, string>();
  for (const m of mediaRows ?? []) {
    if (m.public_url && !coverMap.has(m.property_id)) {
      coverMap.set(m.property_id, m.public_url);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Locality Hero */}
      <div className="rounded-2xl border border-[#9A7B4F]/30 bg-gradient-to-br from-[#0F172A] via-[#16213A] to-[#1E293B] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="bronze" className="border-[#E5C99B]/40 bg-[#9A7B4F]/25 text-[#F4DFB8]">
            {loc.name}, {loc.city}
          </Badge>
          {loc.highlights.map((h) => (
            <span
              key={h}
              className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] text-slate-200"
            >
              {h}
            </span>
          ))}
        </div>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{loc.headline}</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">{loc.description}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/dashboard/requirements"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#9A7B4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#82663F]"
          >
            Post Requirement in {loc.name}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/dashboard/properties/submit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            List Property Free (0% Brokerage)
          </Link>
        </div>
      </div>

      {/* Live Published Listings in this Locality */}
      {listings.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title={`No live listings in ${loc.name} right now`}
          description={`Post your requirement for ${loc.name} free and our team will notify you as soon as a verified match arrives.`}
          action={
            <Link
              href="/dashboard/requirements"
              className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Post Requirement Free &rarr;
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => {
            const cover = coverMap.get(item.id);
            return (
              <Card key={item.id} className="overflow-hidden transition hover:shadow-md">
                <Link
                  href={`/properties/${item.id}`}
                  className="relative flex h-44 flex-col justify-between overflow-hidden bg-slate-900 p-4 text-white"
                >
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={item.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <Badge
                      variant="bronze"
                      className="border-white/15 bg-slate-950/70 text-[#E5C99B]"
                    >
                      {item.public_listing_id}
                    </Badge>
                    {item.is_verified && (
                      <Badge variant="success">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </Badge>
                    )}
                  </div>
                </Link>
                <CardContent className="space-y-2.5 pt-4">
                  <p className="text-xs font-medium text-[#9A7B4F]">
                    {item.intent === "rent" ? "Rent" : "Buy"} •{" "}
                    {CATEGORY_LABELS[item.category]}
                  </p>
                  <h2 className="line-clamp-1 text-base font-semibold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-[#9A7B4F]" />
                    {item.locality}, {item.city}
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {formatPrice(Number(item.asking_price))}
                    {item.intent === "rent" ? " / mo" : ""}
                  </p>
                  {item.furnishing && (
                    <p className="text-xs text-slate-500">
                      {FURNISHING_LABELS[item.furnishing]} • {item.availability}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-2">
                    <Link
                      href={`/properties/${item.id}`}
                      className="inline-flex flex-1 items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      View Property &rarr;
                    </Link>
                    <SharePropertyButton
                      propertyId={item.id}
                      title={item.title}
                      locality={`${item.locality}, ${item.city}`}
                      priceText={`${formatPrice(Number(item.asking_price))}${
                        item.intent === "rent" ? " / month" : ""
                      }`}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Other Ahmedabad Localities */}
      <div className="border-t border-slate-200 pt-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Explore Other Popular Areas in Ahmedabad
        </p>
        <div className="flex flex-wrap gap-2">
          {SEO_LOCALITIES.map((other) => (
            <Link
              key={other.slug}
              href={`/areas/${other.slug}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                other.slug === loc.slug
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-[#9A7B4F] hover:text-slate-900"
              }`}
            >
              Properties in {other.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
