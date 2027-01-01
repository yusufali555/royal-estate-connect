import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  AdminDirectoryTabs,
  type BrokerDirectoryRow,
  type ChannelPartnerDirectoryRow,
  type DirectoryTabKey,
  type MemberDirectoryRow,
  type OwnerDirectoryRow,
  type StaffDirectoryRow,
} from "@/components/admin/AdminDirectoryTabs";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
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

  const { tab } = await searchParams;
  const initialTab: DirectoryTabKey =
    tab === "brokers" ||
    tab === "owners" ||
    tab === "channel_partners" ||
    tab === "staff"
      ? tab
      : "members";

  const supabase = await createClient();
  const now = new Date();
  const sevenDaysAgoIso = new Date(
    now.getTime() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();
  const todayStartIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

  const [profilesRes, rolesRes, brokersRes, cpRes, propsRes, staffRes, auditRes] = supabase
    ? await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, full_name, email, phone, city, state, verification_status, is_active, created_at"
          )
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(200),
        supabase.from("user_roles").select("user_id, role, status"),
        supabase
          .from("brokers")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("channel_partners")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("properties")
          .select("created_by")
          .is("deleted_at", null),
        supabase
          .from("staff_permissions")
          .select("user_id, staff_role, is_active, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("audit_logs")
          .select("actor_id, created_at")
          .gte("created_at", sevenDaysAgoIso)
          .limit(1000),
      ])
    : [
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
        { data: [] },
      ];

  const todayCountByActor = new Map<string, number>();
  const weekCountByActor = new Map<string, number>();
  for (const log of auditRes.data ?? []) {
    if (!log.actor_id) continue;
    weekCountByActor.set(
      log.actor_id,
      (weekCountByActor.get(log.actor_id) ?? 0) + 1
    );
    if (log.created_at >= todayStartIso) {
      todayCountByActor.set(
        log.actor_id,
        (todayCountByActor.get(log.actor_id) ?? 0) + 1
      );
    }
  }

  const profiles = profilesRes.data ?? [];
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const rolesByUser = new Map<string, { role: string; status: string }[]>();
  for (const r of rolesRes.data ?? []) {
    const arr = rolesByUser.get(r.user_id) ?? [];
    arr.push({ role: r.role, status: r.status });
    rolesByUser.set(r.user_id, arr);
  }

  const propCountByUser = new Map<string, number>();
  for (const p of propsRes.data ?? []) {
    if (p.created_by) {
      propCountByUser.set(p.created_by, (propCountByUser.get(p.created_by) ?? 0) + 1);
    }
  }

  const members: MemberDirectoryRow[] = profiles.map((p) => ({
    ...p,
    roles: rolesByUser.get(p.id) ?? [],
  }));

  const brokers: BrokerDirectoryRow[] = (brokersRes.data ?? [])
    .filter((b) => profileMap.has(b.user_id))
    .map((b) => {
    const prof = profileMap.get(b.user_id);
    const rStatus =
      (rolesByUser.get(b.user_id) ?? []).find((r) => r.role === "broker")?.status ||
      "pending";
    return {
      id: b.id,
      user_id: b.user_id,
      full_name: prof?.full_name || "Unknown",
      email: prof?.email || "—",
      phone: prof?.phone || null,
      firm_name: b.firm_name,
      rera_registration_no: b.rera_registration_no,
      operating_cities: b.operating_cities ?? [],
      experience_years: b.experience_years,
      verification_status: b.verification_status,
      role_status: rStatus,
      created_at: b.created_at,
    };
  });

  const owners: OwnerDirectoryRow[] = [];
  for (const p of profiles) {
    const ownerRole = (rolesByUser.get(p.id) ?? []).find(
      (r) => r.role === "owner" || r.role === "seller"
    );
    if (ownerRole) {
      owners.push({
        id: p.id,
        full_name: p.full_name,
        email: p.email,
        phone: p.phone,
        city: p.city,
        state: p.state,
        role: ownerRole.role,
        role_status: ownerRole.status,
        properties_count: propCountByUser.get(p.id) ?? 0,
        created_at: p.created_at,
      });
    }
  }

  const channelPartners: ChannelPartnerDirectoryRow[] = (cpRes.data ?? [])
    .filter((cp) => profileMap.has(cp.user_id))
    .map(
    (cp) => {
      const prof = profileMap.get(cp.user_id);
      const rStatus =
        (rolesByUser.get(cp.user_id) ?? []).find((r) => r.role === "channel_partner")
          ?.status || "pending";
      return {
        id: cp.id,
        user_id: cp.user_id,
        full_name: prof?.full_name || "Unknown",
        email: prof?.email || "—",
        phone: prof?.phone || null,
        agency_name: cp.agency_name,
        rera_registration_no: cp.rera_registration_no,
        operating_cities: cp.operating_cities ?? [],
        verification_status: cp.verification_status,
        role_status: rStatus,
        created_at: cp.created_at,
      };
    }
  );

  const staffMap = new Map<string, StaffDirectoryRow>();
  for (const sp of staffRes.data ?? []) {
    const prof = profileMap.get(sp.user_id);
    const userRoles = rolesByUser.get(sp.user_id) ?? [];
    const primaryRole =
      userRoles.find((r) => r.role === "admin" || r.role === "staff")?.role ??
      "staff";
    staffMap.set(sp.user_id, {
      user_id: sp.user_id,
      full_name: prof?.full_name || "Staff User",
      email: prof?.email || "—",
      staff_role: sp.staff_role,
      primary_role: primaryRole,
      is_active: sp.is_active && (prof?.is_active ?? true),
      today_actions: todayCountByActor.get(sp.user_id) ?? 0,
      week_actions: weekCountByActor.get(sp.user_id) ?? 0,
      created_at: sp.created_at,
    });
  }
  for (const r of rolesRes.data ?? []) {
    if (
      (r.role === "admin" || r.role === "staff") &&
      r.status === "approved" &&
      !staffMap.has(r.user_id)
    ) {
      const prof = profileMap.get(r.user_id);
      if (prof) {
        staffMap.set(r.user_id, {
          user_id: r.user_id,
          full_name: prof.full_name || "Admin User",
          email: prof.email || "—",
          staff_role: r.role === "admin" ? "super_admin" : "support_staff",
          primary_role: r.role,
          is_active: prof.is_active ?? true,
          today_actions: todayCountByActor.get(r.user_id) ?? 0,
          week_actions: weekCountByActor.get(r.user_id) ?? 0,
          created_at: prof.created_at,
        });
      }
    }
  }
  const staffMembers: StaffDirectoryRow[] = Array.from(staffMap.values());

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Network Directory — Members, Brokers, Owners, Partners &amp; Staff
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Complete private records for registered members, brokers, owners, channel partners, and dedicated internal staff.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/verification"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Role Approvals
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            &larr; Admin Overview
          </Link>
        </div>
      </div>

      <AdminDirectoryTabs
        initialTab={initialTab}
        currentUserId={ctx.userId}
        isSuperAdmin={ctx.isAdmin}
        members={members}
        brokers={brokers}
        owners={owners}
        channelPartners={channelPartners}
        staffMembers={staffMembers}
      />
    </div>
  );
}
