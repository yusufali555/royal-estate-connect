import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Lock, ShieldCheck } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export default async function ChannelPartnerHubPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/hub");

  const isVerifiedCP = ctx.roles.some(
    (r) =>
      (r.role === "channel_partner" || r.role === "builder") &&
      r.status === "approved"
  );
  const canViewCommission = ctx.isInternalStaff || isVerifiedCP;

  const supabase = await createClient();
  const selectCols = canViewCommission
    ? "id, project_code, project_name, rera_number, city, locality, description, commission_terms_private, status, is_verified"
    : "id, project_code, project_name, rera_number, city, locality, description, status, is_verified";

  const { data: projects } = supabase
    ? await supabase
        .from("builder_projects")
        .select(selectCols)
        .eq("status", "published")
        .order("created_at", { ascending: false })
    : { data: [] };

  type HubProject = {
    id: string;
    project_code: string;
    project_name: string;
    rera_number: string | null;
    city: string;
    locality: string;
    description: string;
    commission_terms_private?: string | null;
    status: string;
    is_verified: boolean;
  };

  const list = (projects ?? []) as unknown as HubProject[];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
            Builder &amp; Channel Partner Hub
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Verified Developer Projects
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Commission terms are restricted to Admin-approved Channel Partners and Builders.
          </p>
        </div>
        <Link
          href="/dashboard/network"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Network Onboarding
        </Link>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No published builder projects yet"
          description="Admin-verified builder projects will appear here with RERA details and partner terms."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {list.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="navy">{p.project_code}</Badge>
                  {p.is_verified && (
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" />
                      RERA Verified
                    </Badge>
                  )}
                </div>
                <CardTitle className="pt-2">{p.project_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-600">
                <p>
                  {p.locality}, {p.city}
                  {p.rera_number ? ` • RERA: ${p.rera_number}` : ""}
                </p>
                <p>{p.description}</p>
                {canViewCommission && p.commission_terms_private && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                    <p className="flex items-center gap-1 font-semibold">
                      <Lock className="h-3.5 w-3.5 text-[#9A7B4F]" />
                      Authorized Channel Partner Terms
                    </p>
                    <p className="mt-1">{p.commission_terms_private}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
