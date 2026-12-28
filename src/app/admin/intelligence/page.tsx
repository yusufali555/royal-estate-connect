import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  buildBuilderDemandReports,
  buildLocalityIntelligence,
  detectPriceOutliers,
  type IntelPropertyRow,
  type IntelRequirementRow,
} from "@/lib/intelligence/market";
import {
  AdminIntelligenceClient,
  type FieldRateNote,
} from "@/components/admin/AdminIntelligenceClient";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminIntelligencePage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/admin/intelligence");
  if (!ctx.isInternalStaff) redirect("/admin");

  const supabase = await createClient();
  const [
    propsRes,
    buyerReqRes,
    tenantReqRes,
    enqRes,
    visitsRes,
    likesRes,
    dealsRes,
    notesRes,
  ] = supabase
    ? await Promise.all([
        supabase
          .from("properties")
          .select(
            "id, public_listing_id, title, city, locality, intent, asking_price, carpet_area_sqft, plot_area_sq_yd, status, created_at, published_at, updated_at"
          )
          .is("deleted_at", null)
          .limit(500),
        supabase
          .from("buyer_requirements")
          .select(
            "preferred_city, preferred_locality, budget_max, status, property_category, bedrooms, min_area_sqft"
          )
          .limit(500),
        supabase
          .from("tenant_requirements")
          .select(
            "preferred_city, preferred_locality, budget_max, status, property_category, bedrooms, min_area_sqft"
          )
          .limit(500),
        supabase.from("enquiries").select("property_id").limit(1000),
        supabase.from("site_visits").select("property_id").limit(1000),
        supabase.from("saved_properties").select("property_id").limit(1000),
        supabase
          .from("partnership_deals")
          .select("property_id, status, created_at, updated_at")
          .limit(500),
        supabase
          .from("audit_logs")
          .select("id, created_at, metadata")
          .eq("action", "market_rate_note")
          .order("created_at", { ascending: false })
          .limit(40),
      ])
    : [
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
      ];

  const requirements: IntelRequirementRow[] = [
    ...(buyerReqRes.data ?? []).map((r) => ({
      preferred_city: r.preferred_city,
      preferred_locality: r.preferred_locality,
      intent: "sale" as const,
      budget_max: Number(r.budget_max || 0),
      status: r.status,
      property_category: r.property_category,
      bedrooms: r.bedrooms,
      min_area_sqft: r.min_area_sqft,
    })),
    ...(tenantReqRes.data ?? []).map((r) => ({
      preferred_city: r.preferred_city,
      preferred_locality: r.preferred_locality,
      intent: "rent" as const,
      budget_max: Number(r.budget_max || 0),
      status: r.status,
      property_category: r.property_category,
      bedrooms: r.bedrooms,
      min_area_sqft: r.min_area_sqft,
    })),
  ];

  const propertyRows = (propsRes.data ?? []) as IntelPropertyRow[];

  const localities = buildLocalityIntelligence({
    properties: propertyRows,
    requirements,
    enquiries: enqRes.data ?? [],
    siteVisits: visitsRes.data ?? [],
    likes: likesRes.data ?? [],
    deals: dealsRes.data ?? [],
  });

  const priceOutliers = detectPriceOutliers(propertyRows);
  const builderReports = buildBuilderDemandReports(requirements);

  const initialNotes: FieldRateNote[] = (notesRes.data ?? []).map((row) => {
    const meta = (row.metadata ?? {}) as Record<string, string>;
    return {
      id: row.id,
      created_at: row.created_at,
      city: meta.city || "Ahmedabad",
      locality: meta.locality || "General",
      intent: meta.intent === "rent" ? "rent" : "sale",
      category: meta.category || "Residential",
      rate_summary: meta.rate_summary || "",
      demand_level: meta.demand_level || "high",
      notes: meta.notes || "",
    };
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Market Intelligence &amp; Locality Rates
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track sale &amp; rent rates, high-demand areas, buyer requirements, and fastest-closing localities.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      <AdminIntelligenceClient
        localities={localities}
        priceOutliers={priceOutliers}
        builderReports={builderReports}
        initialNotes={initialNotes}
      />
    </div>
  );
}
