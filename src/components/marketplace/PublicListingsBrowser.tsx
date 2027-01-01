import React from "react";
import Link from "next/link";
import { Building2, MapPin, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_LABELS, formatPrice, FURNISHING_LABELS } from "@/lib/format/currency";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import type { PublicProperty } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState, AlertBanner } from "@/components/ui/States";
import { SharePropertyButton } from "@/components/properties/SharePropertyButton";
import { SectionQuickTabs } from "@/components/marketplace/SectionQuickTabs";

export async function PublicListingsBrowser({
  title,
  description,
  intent,
  categories,
  searchQuery,
}: {
  title: string;
  description: string;
  intent?: "sale" | "rent";
  categories?: string[];
  searchQuery?: string;
}) {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{description}</p>
        </div>
        <AlertBanner variant="warning" title="Database Connection Pending">
          Configure <code className="font-mono text-xs">.env.local</code> and apply Phase 1 &amp;
          Phase 2 migrations to load live approved properties.
        </AlertBanner>
      </div>
    );
  }

  let query = supabase
    .from("properties")
    .select(PUBLIC_PROPERTY_SELECT)
    .eq("status", "published")
    .is("deleted_at", null)
    .order("published_at", { ascending: false })
    .limit(30);

  if (intent) {
    query = query.eq("intent", intent);
  }
  if (categories && categories.length > 0) {
    query = query.in("category", categories);
  }
  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.trim();
    query = query.or(`city.ilike.%${q}%,locality.ilike.%${q}%,title.ilike.%${q}%`);
  }

  const { data } = await query;
  const listings = (data ?? []) as PublicProperty[];

  const propertyIds = listings.map((l) => l.id);
  const { data: mediaRows } =
    propertyIds.length > 0
      ? await supabase
          .from("property_media")
          .select("property_id, public_url")
          .in("property_id", propertyIds)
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
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin-Verified • Public-Safe Fields Only
        </div>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>

      <SectionQuickTabs defaultIntent={intent} sectionTitle={title}>
        {listings.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No published properties match right now"
            description="Only admin-approved properties appear here. Check back soon or submit a buyer requirement."
            action={
              <Link
                href="/register?role=owner"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                List Your Property
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
          {listings.map((item) => {
            const cover = coverMap.get(item.id);
            return (
              <Card key={item.id} className="overflow-hidden flex flex-col">
                <div className="relative h-48 bg-slate-200">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <Building2 className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <Badge variant="navy">{item.public_listing_id}</Badge>
                    {item.is_verified && <Badge variant="success">Verified</Badge>}
                  </div>
                </div>
                <CardContent className="flex flex-1 flex-col justify-between space-y-3 pt-5">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#9A7B4F]">
                      {item.intent === "sale" ? "Sale" : "Rent"} •{" "}
                      {CATEGORY_LABELS[item.category]}
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 line-clamp-1">
                      {item.title}
                    </h2>
                    <p className="flex items-center gap-1.5 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                      {item.locality}, {item.city}
                    </p>
                    <p className="text-xl font-bold text-slate-900">
                      {formatPrice(Number(item.asking_price))}
                    </p>
                    <p className="text-xs text-slate-600">
                      {item.bedrooms !== null ? `${item.bedrooms} Beds • ` : ""}
                      {item.bathrooms !== null ? `${item.bathrooms} Baths • ` : ""}
                      {item.carpet_area_sqft ? `${item.carpet_area_sqft} sq.ft.` : item.availability}
                    </p>
                    {item.furnishing && (
                      <p className="text-xs text-slate-500">
                        {FURNISHING_LABELS[item.furnishing]} • {item.parking_spaces} Parking
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/properties/${item.id}`}
                      className="inline-flex flex-1 items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      View Property &amp; Request Details
                    </Link>
                    <SharePropertyButton
                      propertyId={item.id}
                      title={item.title}
                      locality={`${item.locality}, ${item.city}`}
                      priceText={`${formatPrice(Number(item.asking_price))}${item.intent === "rent" ? " / month" : ""}`}
                      compact
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
        )}
      </SectionQuickTabs>
    </div>
  );
}
