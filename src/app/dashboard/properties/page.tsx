import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  MyPropertiesClient,
  type MySubmissionItem,
} from "@/components/dashboard/MyPropertiesClient";
import { AlertBanner } from "@/components/ui/States";

export default async function MyPropertiesPage() {
  const ctx = await getCurrentUserContext();

  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }

  if (!ctx.userId) {
    redirect("/login?redirectTo=/dashboard/properties");
  }

  const supabase = await createClient();
  const { data: submissions } = supabase
    ? await supabase
        .from("property_submissions")
        .select(
          "id, submission_code, status, admin_notes, leakage_flags, created_at, properties(id, public_listing_id, title, city, locality, asking_price, intent, status, published_at)"
        )
        .eq("submitted_by", ctx.userId)
        .order("created_at", { ascending: false })
    : { data: [] };

  const propIds = (submissions ?? [])
    .map((sub) => {
      const p = Array.isArray(sub.properties) ? sub.properties[0] : sub.properties;
      return p?.id;
    })
    .filter((id): id is string => Boolean(id));

  const statsClient = tryCreateAdminClient() ?? supabase;
  let savesRes: { data: { property_id: string | null }[] | null } = { data: [] };
  let enquiriesRes: { data: { property_id: string | null }[] | null } = { data: [] };
  let visitsRes: { data: { property_id: string | null }[] | null } = { data: [] };
  let mediaRes: {
    data:
      | { id: string; property_id: string; public_url: string; sort_order: number }[]
      | null;
  } = { data: [] };

  if (statsClient && propIds.length > 0) {
    try {
      [savesRes, enquiriesRes, visitsRes, mediaRes] = await Promise.all([
        statsClient
          .from("saved_properties")
          .select("property_id")
          .in("property_id", propIds),
        statsClient
          .from("enquiries")
          .select("property_id")
          .in("property_id", propIds),
        statsClient
          .from("site_visits")
          .select("property_id")
          .in("property_id", propIds),
        statsClient
          .from("property_media")
          .select("id, property_id, public_url, sort_order")
          .in("property_id", propIds)
          .order("sort_order", { ascending: true }),
      ]);
    } catch {
      // Non-blocking fallback if stats query is restricted
    }
  }

  const mediaByProp = new Map<string, { id: string; public_url: string; sort_order: number }[]>();
  for (const m of mediaRes.data ?? []) {
    const arr = mediaByProp.get(m.property_id) ?? [];
    arr.push(m);
    mediaByProp.set(m.property_id, arr);
  }

  const countByProp = (rows: { property_id: string | null }[] | null | undefined) => {
    const map = new Map<string, number>();
    for (const r of rows ?? []) {
      if (!r.property_id) continue;
      map.set(r.property_id, (map.get(r.property_id) ?? 0) + 1);
    }
    return map;
  };

  const savesByProp = countByProp(savesRes.data);
  const enquiriesByProp = countByProp(enquiriesRes.data);
  const visitsByProp = countByProp(visitsRes.data);

  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const nowMs = new Date().getTime();

  const items: MySubmissionItem[] = (submissions ?? []).map((sub) => {
    const prop = Array.isArray(sub.properties) ? sub.properties[0] : sub.properties;
    const rawFlags = Array.isArray(sub.leakage_flags)
      ? (sub.leakage_flags as { field?: string }[])
      : [];
    const flaggedPhotoFields = rawFlags
      .map((f) => f.field || "")
      .filter((f) => f.startsWith("photo_"));
    const publishedAtStr =
      prop && "published_at" in prop && typeof prop.published_at === "string"
        ? prop.published_at
        : null;
    const needsThirtyDayReview = Boolean(
      prop &&
        prop.status === "published" &&
        publishedAtStr &&
        nowMs - new Date(publishedAtStr).getTime() >= thirtyDaysMs
    );

    return {
      id: sub.id,
      submission_code: sub.submission_code,
      status: sub.status,
      admin_notes: sub.admin_notes,
      flaggedPhotoFields,
      property: prop
        ? {
            id: prop.id,
            public_listing_id: prop.public_listing_id,
            title: prop.title,
            city: prop.city,
            locality: prop.locality,
            asking_price: Number(prop.asking_price),
            intent: prop.intent as "sale" | "rent",
            status: prop.status,
            needsThirtyDayReview,
            savesCount: savesByProp.get(prop.id) ?? 0,
            enquiriesCount: enquiriesByProp.get(prop.id) ?? 0,
            visitsCount: visitsByProp.get(prop.id) ?? 0,
            photos: mediaByProp.get(prop.id) ?? [],
          }
        : null,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Property Submissions</h1>
          <p className="mt-1 text-sm text-slate-500">
            Edit price, pause/resume, or mark your properties Sold or Rented anytime.
          </p>
        </div>
        <Link
          href="/dashboard/properties/submit"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Submit New Property
        </Link>
      </div>

      <MyPropertiesClient items={items} />
    </div>
  );
}
