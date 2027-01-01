import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import type { PublicProperty } from "@/types/database";
import { AlertBanner } from "@/components/ui/States";
import {
  LikedPropertiesClient,
  type LikedPropertyItem,
} from "@/components/dashboard/LikedPropertiesClient";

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
  const coverMap = new Map<string, string>();
  for (const m of mediaRes.data ?? []) {
    if (m.public_url && !coverMap.has(m.property_id)) {
      coverMap.set(m.property_id, m.public_url);
    }
  }

  const items: LikedPropertyItem[] = savedIds
    .map((id) => propById.get(id))
    .filter((p): p is PublicProperty => Boolean(p))
    .map((property) => ({
      property,
      coverUrl: coverMap.get(property.id) ?? null,
    }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Liked Properties</h1>
          <p className="mt-1 text-sm text-slate-500">
            Properties you liked and shortlisted — compare up to 3 side-by-side.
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

      <LikedPropertiesClient items={items} />
    </div>
  );
}
