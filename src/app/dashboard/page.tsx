import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Shield, UserCheck, Building, Briefcase } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { AlertBanner } from "@/components/ui/States";
import { LanguageSwitcher, T } from "@/components/i18n/LanguageProvider";

export default async function DashboardPage() {
  const ctx = await getCurrentUserContext();

  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <AlertBanner variant="warning" title="Supabase Not Configured">
          Add your <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
          <code className="font-mono text-xs">.env.local</code> and apply the migration in{" "}
          <code className="font-mono text-xs">supabase/migrations/</code> to activate the
          authenticated dashboard.
        </AlertBanner>
      </div>
    );
  }

  if (!ctx.userId) {
    redirect("/login?redirectTo=/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
            Private Member Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Welcome, {ctx.profile?.full_name || ctx.email}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your personal identity and contact details are protected and never exposed on public listings.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {ctx.isInternalStaff && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Shield className="h-4 w-4" />
              Admin Command Centre
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              <T k="lang.settingsTitle" />
            </p>
            <p className="text-xs text-slate-500">
              <T k="lang.settingsDesc" />
            </p>
          </div>
          <LanguageSwitcher />
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-4 w-4 text-[#9A7B4F]" />
              Account &amp; Roles
            </CardTitle>
            <CardDescription>Active and pending network roles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {ctx.roles.length === 0 ? (
              <p className="text-sm text-slate-500">No roles assigned yet.</p>
            ) : (
              ctx.roles.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                >
                  <span className="text-sm font-medium capitalize text-slate-800">
                    {r.role.replace("_", " ")}
                  </span>
                  <Badge
                    variant={
                      r.status === "approved"
                        ? "success"
                        : r.status === "pending"
                          ? "warning"
                          : "danger"
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building className="h-4 w-4 text-[#9A7B4F]" />
              Property Submissions
            </CardTitle>
            <CardDescription>Submit and track private listings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Submit residential, commercial, or land listings with auto-watermarked photos
              and private ownership protection.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/properties/submit"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Submit Property
              </Link>
              <Link
                href="/dashboard/properties"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                My Submissions
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Briefcase className="h-4 w-4 text-[#9A7B4F]" />
              Requirements &amp; Network
            </CardTitle>
            <CardDescription>Buyer matching, Brokers &amp; Builders</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Submit buy/rent requirements, complete professional onboarding, or access
              the Channel Partner Hub.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/requirements"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Requirements
              </Link>
              <Link
                href="/dashboard/network"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Network Onboarding
              </Link>
              <Link
                href="/dashboard/hub"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Partner Hub
              </Link>
              <Link
                href="/dashboard/deals"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Partnership Deals
              </Link>
              <Link
                href="/dashboard/messages"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Messages
              </Link>
              <Link
                href="/dashboard/notifications"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Notifications
              </Link>
              <Link
                href="/dashboard/site-visits"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Site Visits
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
