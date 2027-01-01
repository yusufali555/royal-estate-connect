import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  BarChart3,
  FileCheck2,
  Inbox,
  Lock,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { brandConfig } from "@/config/brand";
import { AdminContactSettings } from "@/components/admin/AdminContactSettings";
import { AdminBannerManager } from "@/components/admin/AdminBannerManager";
import {
  DEFAULT_HOMEPAGE_BANNERS,
  type HomepageBannerSettings,
} from "@/config/banners";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format/currency";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminPage() {
  const ctx = await getCurrentUserContext();

  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <AlertBanner variant="warning" title="Supabase Not Configured">
          Configure <code className="font-mono text-xs">.env.local</code> and run the
          database migrations before accessing the Admin Command Centre.
        </AlertBanner>
      </div>
    );
  }

  if (!ctx.userId) redirect("/admin/login");

  if (!ctx.isInternalStaff) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Card>
          <CardHeader>
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <CardTitle>Restricted Administrative Area</CardTitle>
            <CardDescription>
              Your account does not have internal staff or administrator permissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-slate-900 hover:underline"
            >
              Return to Member Dashboard
            </Link>
            <Link
              href="/admin/login"
              className="text-sm font-semibold text-[#9A7B4F] hover:underline"
            >
              Sign in as Admin &rarr;
            </Link>
            <SignOutButton />
          </CardContent>
        </Card>
      </div>
    );
  }

  const supabase = await createClient();
  const now = new Date();

  const [
    usersRes,
    publishedRes,
    pendingPropsRes,
    pendingEnqRes,
    dealsRes,
    agreementsRes,
    buyerReqRes,
    tenantReqRes,
    pendingVerificationRes,
    newUsers24hRes,
    contactSettingsRes,
    bannerSettingsRes,
  ] = supabase
    ? await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .is("deleted_at", null),
        supabase
          .from("properties")
          .select("id", { count: "exact", head: true })
          .eq("status", "published"),
        supabase
          .from("property_submissions")
          .select("id", { count: "exact", head: true })
          .in("status", ["submitted", "under_review"]),
        supabase
          .from("enquiries")
          .select("id", { count: "exact", head: true })
          .eq("status", "new"),
        supabase
          .from("partnership_deals")
          .select("id", { count: "exact", head: true })
          .not("status", "in", '("cancelled","settlement_completed")'),
        supabase.from("brokerage_agreements").select("total_agreed_brokerage"),
        supabase
          .from("buyer_requirements")
          .select("id", { count: "exact", head: true })
          .eq("status", "submitted"),
        supabase
          .from("tenant_requirements")
          .select("id", { count: "exact", head: true })
          .eq("status", "submitted"),
        supabase
          .from("user_roles")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .is("deleted_at", null)
          .gte("created_at", new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()),
        supabase
          .from("platform_settings")
          .select("value")
          .eq("key", "contact_details")
          .maybeSingle(),
        supabase
          .from("platform_settings")
          .select("value")
          .eq("key", "homepage_banners")
          .maybeSingle(),
      ])
    : [
        { count: 0 },
        { count: 0 },
        { count: 0 },
        { count: 0 },
        { count: 0 },
        { data: [] },
        { count: 0 },
        { count: 0 },
        { count: 0 },
        { count: 0 },
        { data: null },
        { data: null },
      ];

  const totalBrokerageExpected = (agreementsRes.data ?? []).reduce(
    (sum, r) => sum + Number(r.total_agreed_brokerage || 0),
    0
  );

  const pendingRequirementsCount =
    (buyerReqRes.count ?? 0) + (tenantReqRes.count ?? 0);

  const modules: {
    title: string;
    desc: string;
    href: string;
    icon: typeof FileCheck2;
    badgeCount?: number;
    badgeLabel?: string;
  }[] = [
    {
      title: "Property Approvals",
      desc: "Review submissions, leakage flags, private docs, and publish listings.",
      href: "/admin/approvals",
      icon: FileCheck2,
      badgeCount: pendingPropsRes.count ?? 0,
      badgeLabel: "pending",
    },
    {
      title: "Enquiry Inbox",
      desc: "Manage public ENQ-xxxx enquiries, staff assignment, and site visits.",
      href: "/admin/enquiries",
      icon: Inbox,
      badgeCount: pendingEnqRes.count ?? 0,
      badgeLabel: "new",
    },
    {
      title: "Requirement Matching",
      desc: "Score and match buyer/tenant requirements against published inventory.",
      href: "/admin/matching",
      icon: Sparkles,
      badgeCount: pendingRequirementsCount,
      badgeLabel: "new",
    },
    {
      title: "Deals & Brokerage",
      desc: "Manage partnership deals, split agreements, and settlement records.",
      href: "/admin/deals",
      icon: Activity,
      badgeCount: dealsRes.count ?? 0,
      badgeLabel: "active",
    },
    {
      title: "Members & Users",
      desc: "All registered members, contact details, roles, and account statuses.",
      href: "/admin/users?tab=members",
      icon: Users,
      badgeCount: newUsers24hRes.count ?? 0,
      badgeLabel: "new",
    },
    {
      title: "Brokers Directory",
      desc: "Independent brokers, firm names, RERA numbers, and operating cities.",
      href: "/admin/users?tab=brokers",
      icon: Activity,
    },
    {
      title: "Property Owners",
      desc: "Property owners & sellers with contact details and listing counts.",
      href: "/admin/users?tab=owners",
      icon: FileCheck2,
    },
    {
      title: "Channel Partners",
      desc: "Authorized channel partner agencies, RERA IDs, and verification status.",
      href: "/admin/users?tab=channel_partners",
      icon: ShieldCheck,
    },
    {
      title: "Verification Centre",
      desc: "Approve, reject, or suspend Brokers, Channel Partners, and Builders.",
      href: "/admin/verification",
      icon: ShieldCheck,
      badgeCount: pendingVerificationRes.count ?? 0,
      badgeLabel: "pending",
    },
    {
      title: "Audit Logs",
      desc: "Inspect append-only security, private document access, and brokerage logs.",
      href: "/admin/audit-logs",
      icon: Lock,
    },
    {
      title: "Market Intelligence",
      desc: "Locality sale/rent rates, high-demand areas, requirements, and closing speed.",
      href: "/admin/intelligence",
      icon: BarChart3,
    },
    {
      title: "WhatsApp Desk",
      desc: "Daily visit briefings for staff and 1-click WhatsApp replies for open enquiries.",
      href: "/admin/whatsapp",
      icon: MessageCircle,
      badgeCount: pendingEnqRes.count ?? 0,
      badgeLabel: "open",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="navy">
              <Lock className="h-3 w-3" />
              Admin Command Centre
            </Badge>
            <Badge variant="bronze">
              {ctx.isAdmin ? "Super Admin" : "Staff RBAC"}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Central Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Signed in as {ctx.profile?.full_name || ctx.email}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SignOutButton />
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Total Users", value: String(usersRes.count ?? 0), icon: Users },
          {
            label: "Published Properties",
            value: String(publishedRes.count ?? 0),
            icon: FileCheck2,
          },
          {
            label: "Pending Approvals",
            value: String(pendingPropsRes.count ?? 0),
            icon: ShieldCheck,
          },
          {
            label: "New Enquiries",
            value: String(pendingEnqRes.count ?? 0),
            icon: Inbox,
          },
          {
            label: "Active Partnership Deals",
            value: String(dealsRes.count ?? 0),
            icon: Activity,
          },
          {
            label: "Brokerage Agreed",
            value: formatPrice(totalBrokerageExpected),
            icon: Lock,
          },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {item.label}
                </p>
                <item.icon className="h-4 w-4 text-[#9A7B4F]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Command Centre Modules */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => (
          <Link key={m.href} href={m.href} className="group">
            <Card className="h-full transition group-hover:border-slate-400">
              <CardContent className="space-y-2 pt-6">
                <div className="flex items-center justify-between gap-2">
                  <m.icon className="h-5 w-5 text-[#9A7B4F]" />
                  {typeof m.badgeCount === "number" && m.badgeCount > 0 && (
                    <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      {m.badgeCount} {m.badgeLabel || "new"}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-[#9A7B4F]">
                  {m.title}
                </h2>
                <p className="text-xs leading-relaxed text-slate-500">{m.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Editable Homepage Ad & Offer Banner */}
      {(() => {
        const bannerVal =
          (bannerSettingsRes.data?.value as Partial<HomepageBannerSettings> | null) ??
          null;
        const initialBannerSettings: HomepageBannerSettings =
          bannerVal && Array.isArray(bannerVal.slides)
            ? {
                enabled:
                  typeof bannerVal.enabled === "boolean"
                    ? bannerVal.enabled
                    : true,
                slides: bannerVal.slides,
              }
            : DEFAULT_HOMEPAGE_BANNERS;
        return (
          <AdminBannerManager
            initialSettings={initialBannerSettings}
            canEdit={ctx.isAdmin}
          />
        );
      })()}

      {/* Editable Support Contact Details */}
      {(() => {
        const contactVal =
          (contactSettingsRes.data?.value as {
            email?: string;
            phone?: string;
          } | null) ?? null;
        return (
          <AdminContactSettings
            initialEmail={contactVal?.email || brandConfig.supportEmail}
            initialPhone={contactVal?.phone || brandConfig.supportPhone}
            canEdit={ctx.isAdmin}
          />
        );
      })()}
    </div>
  );
}
