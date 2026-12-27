import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  FileCheck2,
  Inbox,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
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

  if (!ctx.userId) redirect("/login?redirectTo=/admin");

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
          <CardContent className="flex items-center justify-between">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-slate-900 hover:underline"
            >
              Return to Member Dashboard
            </Link>
            <SignOutButton />
          </CardContent>
        </Card>
      </div>
    );
  }

  const supabase = await createClient();
  const [usersRes, publishedRes, pendingPropsRes, pendingEnqRes, dealsRes, agreementsRes] =
    supabase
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
        ])
      : [
          { count: 0 },
          { count: 0 },
          { count: 0 },
          { count: 0 },
          { count: 0 },
          { data: [] },
        ];

  const totalBrokerageExpected = (agreementsRes.data ?? []).reduce(
    (sum, r) => sum + Number(r.total_agreed_brokerage || 0),
    0
  );

  const modules = [
    {
      title: "Property Approvals",
      desc: "Review submissions, leakage flags, private docs, and publish listings.",
      href: "/admin/approvals",
      icon: FileCheck2,
    },
    {
      title: "Enquiry Inbox",
      desc: "Manage public ENQ-xxxx enquiries, staff assignment, and site visits.",
      href: "/admin/enquiries",
      icon: Inbox,
    },
    {
      title: "Requirement Matching",
      desc: "Score and match buyer/tenant requirements against published inventory.",
      href: "/admin/matching",
      icon: Sparkles,
    },
    {
      title: "Deals & Brokerage",
      desc: "Manage partnership deals, split agreements, and settlement records.",
      href: "/admin/deals",
      icon: Activity,
    },
    {
      title: "Members & Users",
      desc: "All registered members, contact details, roles, and account statuses.",
      href: "/admin/users?tab=members",
      icon: Users,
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
    },
    {
      title: "Audit Logs",
      desc: "Inspect append-only security, private document access, and brokerage logs.",
      href: "/admin/audit-logs",
      icon: Lock,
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
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Member View
          </Link>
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
                <m.icon className="h-5 w-5 text-[#9A7B4F]" />
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-[#9A7B4F]">
                  {m.title}
                </h2>
                <p className="text-xs leading-relaxed text-slate-500">{m.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
