import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, MessageCircle } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { AlertBanner } from "@/components/ui/States";
import {
  AdminWhatsAppBriefing,
  type BriefingContact,
  type BriefingEnquiry,
  type BriefingVisit,
} from "@/components/admin/AdminWhatsAppBriefing";

function formatWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default async function AdminWhatsAppPage() {
  const ctx = await getCurrentUserContext();

  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/admin/login");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  const todayIst = new Date(istMs);
  const todayKey = todayIst.toISOString().slice(0, 10);
  const tomorrowKey = new Date(istMs + 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const todayStartIso = new Date(`${todayKey}T00:00:00.000+05:30`).toISOString();

  const [visitsRes, openEnqListRes, teamProfilesRes] = supabase
    ? await Promise.all([
        supabase
          .from("site_visits")
          .select(
            "id, scheduled_for, status, notes, property_id, requested_by, properties(public_listing_id, title, locality, city)"
          )
          .in("status", ["requested", "scheduled"])
          .gte("scheduled_for", todayStartIso)
          .order("scheduled_for", { ascending: true })
          .limit(25),
        supabase
          .from("enquiries")
          .select(
            "enquiry_code, visitor_name, visitor_phone, budget, properties(public_listing_id, title)"
          )
          .in("status", ["new", "assigned", "contacted"])
          .order("created_at", { ascending: false })
          .limit(15),
        supabase
          .from("user_roles")
          .select("user_id, role, profiles(id, full_name, phone, deleted_at)")
          .in("role", ["admin", "staff"])
          .eq("status", "approved")
          .limit(12),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const visitRows = visitsRes.data ?? [];
  const visitPropertyIds = Array.from(
    new Set(visitRows.map((v) => v.property_id).filter(Boolean))
  ) as string[];
  const visitRequesterIds = Array.from(
    new Set(visitRows.map((v) => v.requested_by).filter(Boolean))
  ) as string[];

  const [privateDetailsRes, requestersRes] =
    supabase && (visitPropertyIds.length > 0 || visitRequesterIds.length > 0)
      ? await Promise.all([
          visitPropertyIds.length > 0
            ? supabase
                .from("property_private_details")
                .select(
                  "property_id, full_address, google_maps_link, owner_legal_name, owner_mobile"
                )
                .in("property_id", visitPropertyIds)
            : Promise.resolve({ data: [] }),
          visitRequesterIds.length > 0
            ? supabase
                .from("profiles")
                .select("id, full_name, phone")
                .in("id", visitRequesterIds)
            : Promise.resolve({ data: [] }),
        ])
      : [{ data: [] }, { data: [] }];

  const privateByProp = new Map(
    (privateDetailsRes.data ?? []).map((d) => [d.property_id, d])
  );
  const requesterById = new Map(
    (requestersRes.data ?? []).map((p) => [p.id, p])
  );

  const briefingVisits: BriefingVisit[] = visitRows
    .filter((v) => Boolean(v.scheduled_for))
    .map((v) => {
      const prop = Array.isArray(v.properties) ? v.properties[0] : v.properties;
      const priv = v.property_id ? privateByProp.get(v.property_id) : undefined;
      const req = v.requested_by ? requesterById.get(v.requested_by) : undefined;
      return {
        id: v.id,
        scheduled_for: v.scheduled_for as string,
        status: v.status,
        notes: v.notes ?? null,
        property_code: prop?.public_listing_id ?? null,
        property_title: prop?.title ?? null,
        locality: prop?.locality ?? null,
        city: prop?.city ?? null,
        full_address: priv?.full_address ?? null,
        google_maps_link: priv?.google_maps_link ?? null,
        owner_name: priv?.owner_legal_name ?? null,
        owner_mobile: priv?.owner_mobile ?? null,
        requester_name: req?.full_name ?? null,
        requester_phone: req?.phone ?? null,
      };
    });

  const briefingEnquiries: BriefingEnquiry[] = (openEnqListRes.data ?? []).map(
    (e) => {
      const prop = Array.isArray(e.properties) ? e.properties[0] : e.properties;
      return {
        enquiry_code: e.enquiry_code,
        visitor_name: e.visitor_name,
        visitor_phone: e.visitor_phone,
        property_code: prop?.public_listing_id ?? null,
        property_title: prop?.title ?? null,
        budget: e.budget ?? null,
      };
    }
  );

  const teamContacts: BriefingContact[] = (teamProfilesRes.data ?? []).flatMap(
    (row) => {
      const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      if (!p || p.deleted_at || !p.phone) return [];
      return [
        {
          id: p.id,
          name: p.full_name || (row.role === "admin" ? "Admin" : "Staff"),
          phone: p.phone,
          source: "team" as const,
        },
      ];
    }
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Admin WhatsApp Desk
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            WhatsApp Briefings &amp; 1-Click Client Follow-Ups
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Send daily visit briefings to staff and reply to client enquiries on WhatsApp in one tap.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      {/* 1. Team WhatsApp Morning Briefing */}
      <AdminWhatsAppBriefing
        visits={briefingVisits}
        openEnquiries={briefingEnquiries}
        teamContacts={teamContacts}
        todayKey={todayKey}
        tomorrowKey={tomorrowKey}
      />

      {/* 2. 1-Click WhatsApp Client Reply for Open Enquiries */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            1-Click WhatsApp Client Replies ({briefingEnquiries.length})
          </CardTitle>
          <CardDescription>
            Tap any open enquiry below to open WhatsApp with a ready-to-send message.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {briefingEnquiries.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No open enquiries waiting right now.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {briefingEnquiries.map((enq) => {
                const waDigits = formatWhatsAppNumber(enq.visitor_phone);
                const msg = `Hello ${enq.visitor_name}, thank you for your enquiry (${enq.enquiry_code}) on Royal Estate Connect${
                  enq.property_title
                    ? ` for "${enq.property_title}" (${enq.property_code || ""})`
                    : ""
                }. Let us know a convenient time to share full details or schedule a site visit!`;
                const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                  msg
                )}`;

                return (
                  <div
                    key={enq.enquiry_code}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="navy">{enq.enquiry_code}</Badge>
                        <span className="text-sm font-semibold text-slate-900">
                          {enq.visitor_name}
                        </span>
                        <span className="font-mono text-xs text-slate-500">
                          {enq.visitor_phone}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {enq.property_title
                          ? `${enq.property_title} (${enq.property_code || "—"})`
                          : "General Requirement"}
                        {enq.budget ? ` • Budget: ${enq.budget}` : ""}
                      </p>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp Client</span>
                      <ExternalLink className="h-3 w-3 opacity-80" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
