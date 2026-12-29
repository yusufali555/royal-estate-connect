import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ApprovalsClient, type AdminSubmissionItem } from "@/components/admin/ApprovalsClient";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminApprovalsPage() {
  const ctx = await getCurrentUserContext();

  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }

  if (!ctx.userId) redirect("/login?redirectTo=/admin/approvals");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const { data: rows } = supabase
    ? await supabase
        .from("property_submissions")
        .select(
          "id, submission_code, submitted_by, status, leakage_flags, admin_notes, created_at, property_id, properties(id, public_listing_id, title, description, city, locality, asking_price, intent, category, is_verified)"
        )
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const propertyIds = (rows ?? []).map((r) => r.property_id).filter(Boolean);
  const submitterIds = Array.from(
    new Set((rows ?? []).map((r) => r.submitted_by).filter(Boolean))
  );

  const [privRes, docsRes, mediaRes, submittersRes] =
    supabase && propertyIds.length > 0
      ? await Promise.all([
          supabase
            .from("property_private_details")
            .select("*")
            .in("property_id", propertyIds),
          supabase
            .from("property_documents")
            .select("id, property_id, file_name, storage_path")
            .in("property_id", propertyIds),
          supabase
            .from("property_media")
            .select("id, property_id, public_url, storage_path, sort_order")
            .in("property_id", propertyIds)
            .order("sort_order", { ascending: true }),
          submitterIds.length > 0
            ? supabase
                .from("profiles")
                .select("id, full_name, email, phone")
                .in("id", submitterIds)
            : Promise.resolve({ data: [] }),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const privMap = new Map(
    (privRes.data ?? []).map((p) => [p.property_id, p])
  );
  const submitterMap = new Map(
    (submittersRes.data ?? []).map((s) => [s.id, s])
  );
  const docsMap = new Map<string, { id: string; file_name: string; storage_path: string }[]>();
  for (const d of docsRes.data ?? []) {
    const arr = docsMap.get(d.property_id) ?? [];
    arr.push({ id: d.id, file_name: d.file_name, storage_path: d.storage_path });
    docsMap.set(d.property_id, arr);
  }
  const mediaMap = new Map<
    string,
    { id: string; public_url: string; storage_path: string; sort_order: number }[]
  >();
  for (const m of mediaRes.data ?? []) {
    const arr = mediaMap.get(m.property_id) ?? [];
    arr.push(m);
    mediaMap.set(m.property_id, arr);
  }

  const items: AdminSubmissionItem[] = (rows ?? []).map((r) => ({
    id: r.id,
    submission_code: r.submission_code,
    status: r.status,
    leakage_flags: Array.isArray(r.leakage_flags) ? r.leakage_flags : [],
    admin_notes: r.admin_notes,
    created_at: r.created_at,
    submitter: submitterMap.get(r.submitted_by) ?? null,
    property: Array.isArray(r.properties) ? r.properties[0] : r.properties,
    private_details: privMap.get(r.property_id) ?? null,
    documents: docsMap.get(r.property_id) ?? [],
    media: mediaMap.get(r.property_id) ?? [],
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Property Approvals Queue</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review submissions, automated leakage flags, submitter/referrer details, and publish approved listings.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      <ApprovalsClient items={items} />
    </div>
  );
}
