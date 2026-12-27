import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DealsClient, type DealItem } from "@/components/dashboard/DealsClient";
import { AlertBanner } from "@/components/ui/States";

export default async function DashboardDealsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/deals");

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from("partnership_deals")
        .select("id, deal_code, title, deal_type, city, locality, estimated_deal_value, status, created_at")
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
          PARTNERSHIP DEALS
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Broker Collaboration &amp; Deal Tracking
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          All deal records are strictly private to authorized participants and Admin staff.
        </p>
      </div>
      <DealsClient deals={(data ?? []) as DealItem[]} />
    </div>
  );
}
