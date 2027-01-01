import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import {
  calculatePropertyMatchScore,
  matchBuilderProjects,
  type BuilderProjectCandidate,
  type MatchableRequirement,
} from "@/lib/matching/scoreEngine";
import type { PublicProperty } from "@/types/database";
import {
  AdminMatchingClient,
  type AdminRequirementRow,
  type LikedPropertySummary,
} from "@/components/admin/AdminMatchingClient";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminMatchingPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/admin/login");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const [buyerRes, tenantRes, propsRes, savedRes, builderProjRes] = supabase
    ? await Promise.all([
        supabase
          .from("buyer_requirements")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("tenant_requirements")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("properties")
          .select(PUBLIC_PROPERTY_SELECT)
          .eq("status", "published")
          .is("deleted_at", null)
          .limit(100),
        supabase
          .from("saved_properties")
          .select("user_id, property_id, requirement_code, created_at")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("builder_projects")
          .select("id, project_code, project_name, city, locality, description, specifications")
          .in("status", ["published", "approved"])
          .limit(50),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const publishedProps = (propsRes.data ?? []) as PublicProperty[];
  const propMap = new Map(publishedProps.map((p) => [p.id, p]));

  const rawRequirements = [
    ...(buyerRes.data ?? []).map((b) => ({ ...b, type: "buyer" as const })),
    ...(tenantRes.data ?? []).map((t) => ({ ...t, type: "tenant" as const })),
  ].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  const customerIds = Array.from(
    new Set(rawRequirements.map((r) => r.user_id).filter(Boolean))
  );

  const { data: customerProfiles } =
    supabase && customerIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, phone, email")
          .in("id", customerIds)
      : { data: [] };

  const customerMap = new Map(
    (customerProfiles ?? []).map((c) => [c.id, c])
  );

  const likedByUser = new Map<string, LikedPropertySummary[]>();
  for (const s of savedRes.data ?? []) {
    const p = propMap.get(s.property_id);
    if (!p) continue;
    const arr = likedByUser.get(s.user_id) ?? [];
    arr.push({
      propertyId: p.id,
      publicListingId: p.public_listing_id,
      title: p.title,
      locality: p.locality,
      city: p.city,
      askingPrice: Number(p.asking_price),
      requirementCode: s.requirement_code,
    });
    likedByUser.set(s.user_id, arr);
  }

  const builderProjects = (builderProjRes.data ?? []) as BuilderProjectCandidate[];

  const requirements: AdminRequirementRow[] = rawRequirements.map((req) => {
    const expectedIntent = req.type === "tenant" ? "rent" : "sale";
    const suggestedMatches = publishedProps
      .filter((p) => p.intent === expectedIntent)
      .map((p) => calculatePropertyMatchScore(req as MatchableRequirement, p))
      .filter((m) => m.score >= 30)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const builderMatches =
      req.type === "buyer"
        ? matchBuilderProjects(req as MatchableRequirement, builderProjects)
        : [];

    const cust = customerMap.get(req.user_id);

    return {
      ...req,
      isByRexAi: (req.additional_notes || "").includes("[By REX AI]"),
      customerId: req.user_id,
      customerName: cust?.full_name || "Customer",
      customerPhone: cust?.phone || null,
      customerContact: cust?.phone || cust?.email || null,
      likedProperties: likedByUser.get(req.user_id) ?? [],
      suggestedMatches,
      builderMatches,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Admin Requirement Matching Engine
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Customer-liked properties are shown first, followed by automated match suggestions.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      <AdminMatchingClient requirements={requirements} />
    </div>
  );
}
