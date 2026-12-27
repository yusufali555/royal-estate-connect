import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import {
  calculatePropertyMatchScore,
  type MatchableRequirement,
} from "@/lib/matching/scoreEngine";
import type { PublicProperty } from "@/types/database";
import {
  AdminMatchingClient,
  type AdminRequirementRow,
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
  if (!ctx.userId) redirect("/login?redirectTo=/admin/matching");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const [buyerRes, tenantRes, propsRes] = supabase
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
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const publishedProps = (propsRes.data ?? []) as PublicProperty[];

  const rawRequirements = [
    ...(buyerRes.data ?? []).map((b) => ({ ...b, type: "buyer" as const })),
    ...(tenantRes.data ?? []).map((t) => ({ ...t, type: "tenant" as const })),
  ].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  const requirements: AdminRequirementRow[] = rawRequirements.map((req) => {
    const expectedIntent = req.type === "tenant" ? "rent" : "sale";
    const suggestedMatches = publishedProps
      .filter((p) => p.intent === expectedIntent)
      .map((p) => calculatePropertyMatchScore(req as MatchableRequirement, p))
      .filter((m) => m.score >= 30)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return {
      ...req,
      suggestedMatches,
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
            Suggested property matches are calculated automatically against live inventory.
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
