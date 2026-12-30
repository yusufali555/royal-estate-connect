import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart, MapPin, ShieldCheck } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import { CATEGORY_LABELS, formatPrice, FURNISHING_LABELS } from "@/lib/format/currency";
import type { PublicProperty } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";
import { LikePropertyButton } from "@/components/marketplace/LikePropertyButton";

export default async function LikedPropertiesPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/liked");

  const supabase = await createClient();
  const savedRes = supabase
    ? await supabase
        .from("saved_properties")
        .select("property_id, created_at")
        .eq("user_id", ctx.userId)
        .order("created_at", { ascending: false })
        .limit(60)
    : { data: [] };

  const savedIds = (savedRes.data ?? []).map((r) => r.property_id).filter(Boolean);

  const [propsRes, mediaRes] =
    supabase && savedIds.length > 0
      ? await Promise.all([
          supabase
            .from("properties")
            .select(PUBLIC_PROPERTY_SELECT)
            .in("id", savedIds)
            .eq("status", "published")
            .is("deleted_at", null),
          supabase
            .from("property_media")
            .select("property_id, public_url")
            .in("property_id", savedIds)
            .eq("media_type", "photo")
            .order("sort_order", { ascending: true }),
        ])
      : [{ data: [] }, { data: [] }];

  const propById = new Map(
    ((propsRes.data ?? []) as PublicProperty[]).map((p) => [p.id, p])
  );
  const orderedProps = savedIds
    .map((id) => propById.get(id))
    .filter((p): p is PublicProperty => Boolean(p));

  const coverMap = new Map<string, string>();
  for (const m of mediaRes.data ?? []) {
    if (m.public_url && !coverMap.has(m.property_id)) {
      coverMap.set(m.property_id, m.public_url);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Liked Properties</h1>
          <p className="mt-1 text-sm text-slate-500">
            Properties you liked and shortlisted for quick access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/buy"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Browse Properties
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            &larr; Dashboard
          </Link>
        </div>
      </div>

      {orderedProps.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="No liked properties yet"
          description="Tap the Like button on any property listing to save it here for quick access."
          action={
            <Link
              href="/buy"
              className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Explore Properties &rarr;
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {orderedProps.map((item) => {
            const cover = coverMap.get(item.id);
            return (
              <Card
                key={item.id}
                className="flex h-full flex-col overflow-hidden transition hover:border-[#9A7B4F]/50 hover:shadow-md"
              >
                <div className="relative h-44 w-full bg-slate-900">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-xs text-slate-400">
                      {item.public_listing_id}
                    </div>
                  )}
                  <div className="absolute right-2.5 top-2.5">
                    <LikePropertyButton
                      propertyId={item.id}
                      initialLiked={true}
                      size="sm"
                    />
                  </div>
                </div>
                <CardContent className="flex flex-1 flex-col justify-between space-y-3 pt-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="navy">{item.public_listing_id}</Badge>
                      <Badge variant="bronze">
                        {item.intent === "sale" ? "For Sale" : "For Rent"}
                      </Badge>
                      {item.is_verified && (
                        <Badge variant="success">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 line-clamp-1">
                      {item.title}
                    </h2>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-[#9A7B4F]" />
                      {item.locality}, {item.city}
                    </p>
                    <p className="text-xs text-slate-600">
                      {CATEGORY_LABELS[item.category]}
                      {item.furnishing ? ` • ${FURNISHING_LABELS[item.furnishing]}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <p className="text-base font-bold text-slate-900">
                      {formatPrice(Number(item.asking_price))}
                      {item.intent === "rent" ? " / mo" : ""}
                    </p>
                    <Link
                      href={`/properties/${item.id}`}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      View &rarr;
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
