import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AdminDealsClient, type AdminDealRow } from "@/components/admin/AdminDealsClient";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminDealsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/admin/deals");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const { data: dealsData } = supabase
    ? await supabase
        .from("partnership_deals")
        .select(
          "id, deal_code, title, city, status, brokerage_agreements(id, agreement_code, agreement_type, total_agreed_brokerage, status, brokerage_allocations(id, participant_label, share_percentage, allocated_amount, settled_amount, settlement_status))"
        )
        .order("created_at", { ascending: false })
        .limit(40)
    : { data: [] };

  const deals: AdminDealRow[] = (dealsData ?? []).map((d) => ({
    id: d.id,
    deal_code: d.deal_code,
    title: d.title,
    city: d.city,
    status: d.status,
    agreements: (d.brokerage_agreements ?? []).map((a) => ({
      id: a.id,
      agreement_code: a.agreement_code,
      agreement_type: a.agreement_type,
      total_agreed_brokerage: Number(a.total_agreed_brokerage),
      status: a.status,
      allocations: (a.brokerage_allocations ?? []).map((al) => ({
        id: al.id,
        participant_label: al.participant_label,
        share_percentage: Number(al.share_percentage),
        allocated_amount: Number(al.allocated_amount),
        settled_amount: Number(al.settled_amount),
        settlement_status: al.settlement_status,
      })),
    })),
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Deal Management &amp; Brokerage Engine
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage collaboration deals, configurable commission splits, and audit-logged settlements.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      <AdminDealsClient deals={deals} />
    </div>
  );
}
