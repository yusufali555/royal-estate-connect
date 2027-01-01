import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { brandConfig } from "@/config/brand";
import {
  DEFAULT_HOMEPAGE_BANNERS,
  type HomepageBannerSettings,
} from "@/config/banners";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AlertBanner } from "@/components/ui/States";
import { AdminSettingsTabs } from "@/components/admin/AdminSettingsTabs";

export default async function AdminSettingsPage() {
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
  const [contactRes, bannerRes] = supabase
    ? await Promise.all([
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
    : [{ data: null }, { data: null }];

  const contactVal =
    (contactRes.data?.value as { email?: string; phone?: string } | null) ?? null;
  const bannerVal =
    (bannerRes.data?.value as Partial<HomepageBannerSettings> | null) ?? null;

  const initialBannerSettings: HomepageBannerSettings =
    bannerVal && Array.isArray(bannerVal.slides)
      ? {
          enabled:
            typeof bannerVal.enabled === "boolean" ? bannerVal.enabled : true,
          slides: bannerVal.slides,
        }
      : DEFAULT_HOMEPAGE_BANNERS;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
            Admin Settings &amp; Marketing
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Homepage Banners &amp; Support Contact
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage homepage ad/offer slides and official public support details.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      <AdminSettingsTabs
        initialBannerSettings={initialBannerSettings}
        initialEmail={contactVal?.email || brandConfig.supportEmail}
        initialPhone={contactVal?.phone || brandConfig.supportPhone}
        canEdit={ctx.isAdmin}
      />
    </div>
  );
}
