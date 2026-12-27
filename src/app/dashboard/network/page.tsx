import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { NetworkOnboardingClient } from "@/components/dashboard/NetworkOnboardingClient";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { AlertBanner } from "@/components/ui/States";

export default async function NetworkPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/network");

  const supabase = await createClient();
  const [brokerRes, cpRes, builderRes] = supabase
    ? await Promise.all([
        supabase.from("brokers").select("*").eq("user_id", ctx.userId).maybeSingle(),
        supabase.from("channel_partners").select("*").eq("user_id", ctx.userId).maybeSingle(),
        supabase.from("builders").select("*").eq("user_id", ctx.userId).maybeSingle(),
      ])
    : [{ data: null }, { data: null }, { data: null }];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Professional Network Onboarding
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your Broker, Channel Partner, or Builder verification credentials.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/dashboard/hub"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Channel Partner Hub
          </Link>
          <Link
            href="/dashboard/builder/projects"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Builder Projects
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Broker Profile", record: brokerRes.data, name: brokerRes.data?.firm_name },
          { label: "Channel Partner", record: cpRes.data, name: cpRes.data?.agency_name },
          { label: "Builder Profile", record: builderRes.data, name: builderRes.data?.company_name },
        ].map((item) => (
          <Card key={item.label}>
            <CardHeader>
              <CardTitle className="text-sm">{item.label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {item.record ? (
                <>
                  <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                  <Badge
                    variant={
                      item.record.verification_status === "verified" ? "success" : "warning"
                    }
                  >
                    {item.record.verification_status}
                  </Badge>
                </>
              ) : (
                <p className="text-xs text-slate-500">Not submitted</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <NetworkOnboardingClient />
    </div>
  );
}
