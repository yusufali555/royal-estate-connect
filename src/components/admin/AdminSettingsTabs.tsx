"use client";

import React, { useState } from "react";
import { Mail, Megaphone } from "lucide-react";
import type { HomepageBannerSettings } from "@/config/banners";
import { AdminBannerManager } from "@/components/admin/AdminBannerManager";
import { AdminContactSettings } from "@/components/admin/AdminContactSettings";

type SettingsTab = "banners" | "contact";

export function AdminSettingsTabs({
  initialBannerSettings,
  initialEmail,
  initialPhone,
  canEdit,
}: {
  initialBannerSettings: HomepageBannerSettings;
  initialEmail: string;
  initialPhone: string;
  canEdit: boolean;
}) {
  const [tab, setTab] = useState<SettingsTab>("banners");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("banners")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            tab === "banners"
              ? "border-slate-900 bg-slate-900 text-white shadow-sm"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Megaphone className="h-3.5 w-3.5" />
          Homepage Ad Banner (16:9)
        </button>
        <button
          type="button"
          onClick={() => setTab("contact")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            tab === "contact"
              ? "border-slate-900 bg-slate-900 text-white shadow-sm"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Contact &amp; Support Details
        </button>
      </div>

      {tab === "banners" ? (
        <AdminBannerManager
          initialSettings={initialBannerSettings}
          canEdit={canEdit}
        />
      ) : (
        <AdminContactSettings
          initialEmail={initialEmail}
          initialPhone={initialPhone}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}
