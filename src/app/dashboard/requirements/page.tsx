import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  RequirementsClient,
  type RequirementItem,
} from "@/components/dashboard/RequirementsClient";
import { AlertBanner } from "@/components/ui/States";

export default async function RequirementsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/requirements");

  const supabase = await createClient();
  const [buyerRes, tenantRes] = supabase
    ? await Promise.all([
        supabase
          .from("buyer_requirements")
          .select("*")
          .eq("user_id", ctx.userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("tenant_requirements")
          .select("*")
          .eq("user_id", ctx.userId)
          .order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];

  const items: RequirementItem[] = [
    ...(buyerRes.data ?? []).map((b) => ({ ...b, type: "buyer" as const })),
    ...(tenantRes.data ?? []).map((t) => ({ ...t, type: "tenant" as const })),
  ].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-slate-900">
          Buyer &amp; Tenant Requirements
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Submit your property search criteria privately. Admin staff match verified listings without exposing your contact details.
        </p>
      </div>
      <RequirementsClient items={items} />
    </div>
  );
}
