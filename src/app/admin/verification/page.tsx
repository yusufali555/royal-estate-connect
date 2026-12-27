import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  AdminVerificationClient,
  type VerificationUserRow,
} from "@/components/admin/AdminVerificationClient";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminVerificationPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/admin/verification");
  if (!ctx.isAdmin) redirect("/admin");

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from("user_roles")
        .select("id, user_id, role, status, profiles(full_name, email)")
        .order("created_at", { ascending: false })
        .limit(60)
    : { data: [] };

  const rows: VerificationUserRow[] = (data ?? []).map((r) => {
    const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    return {
      roleId: r.id,
      userId: r.user_id,
      fullName: p?.full_name || "Unknown",
      email: p?.email || "—",
      role: r.role,
      status: r.status,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Verification Centre &amp; User Governance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Approve, reject, or suspend Brokers, Channel Partners, Builders, and user roles.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>
      <AdminVerificationClient rows={rows} />
    </div>
  );
}
