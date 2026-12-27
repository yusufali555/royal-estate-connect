import React from "react";
import Link from "next/link";
import { Building2, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/ui/States";

export function CategoryPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Public Discovery • Privacy Protected
        </div>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>

      <EmptyState
        icon={<Building2 className="h-6 w-6" />}
        title="Live Marketplace Listings Activate in Phase 2"
        description="Phase 1 Foundation (database roles, authentication, security, and design system) is active. Property submissions, admin approvals, and public search will connect here in Phase 2."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/register?role=owner"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Register as Owner
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Back to Homepage
            </Link>
          </div>
        }
      />
    </div>
  );
}
