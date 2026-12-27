import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { hasStaffModuleAccess } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  AdminEnquiriesClient,
  type AdminEnquiryItem,
} from "@/components/admin/AdminEnquiriesClient";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminEnquiriesPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/admin/enquiries");
  if (!hasStaffModuleAccess(ctx, ["enquiry_manager", "support_staff"])) {
    redirect("/admin");
  }

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from("enquiries")
        .select("*, properties(title, public_listing_id)")
        .order("created_at", { ascending: false })
        .limit(60)
    : { data: [] };

  const items: AdminEnquiryItem[] = (data ?? []).map((e) => {
    const p = Array.isArray(e.properties) ? e.properties[0] : e.properties;
    return {
      id: e.id,
      enquiry_code: e.enquiry_code,
      property_id: e.property_id,
      visitor_name: e.visitor_name,
      visitor_phone: e.visitor_phone,
      visitor_email: e.visitor_email,
      budget: e.budget,
      message: e.message,
      preferred_contact_time: e.preferred_contact_time,
      status: e.status,
      internal_notes: e.internal_notes,
      created_at: e.created_at,
      property_title: p?.title ?? null,
      public_listing_id: p?.public_listing_id ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Central Enquiry Inbox</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage visitor enquiries, schedule site visits, and record internal notes.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>
      <AdminEnquiriesClient items={items} />
    </div>
  );
}
