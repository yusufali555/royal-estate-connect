import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  SiteVisitsClient,
  type SiteVisitRow,
} from "@/components/dashboard/SiteVisitsClient";
import { AlertBanner } from "@/components/ui/States";

export default async function SiteVisitsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/site-visits");

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from("site_visits")
        .select("id, scheduled_for, status, notes, properties(title, public_listing_id)")
        .eq("requested_by", ctx.userId)
        .order("created_at", { ascending: false })
        .limit(40)
    : { data: [] };

  const visits: SiteVisitRow[] = (data ?? []).map((v) => {
    const p = Array.isArray(v.properties) ? v.properties[0] : v.properties;
    return {
      id: v.id,
      scheduled_for: v.scheduled_for,
      status: v.status,
      notes: v.notes,
      property_title: p?.title ?? null,
      public_listing_id: p?.public_listing_id ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Site Visits</h1>
          <p className="mt-1 text-sm text-slate-500">
            Log and track property site visit requests coordinated by our central desk.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Dashboard
        </Link>
      </div>

      <SiteVisitsClient visits={visits} />
    </div>
  );
}
