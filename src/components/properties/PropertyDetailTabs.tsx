"use client";

import React, { useState } from "react";
import { Building2, MessageSquare } from "lucide-react";

type PropertyTab = "overview" | "enquiry";

export function PropertyDetailTabs({
  photosSection,
  overviewSection,
  enquirySection,
  isOwner,
}: {
  photosSection: React.ReactNode;
  overviewSection: React.ReactNode;
  enquirySection: React.ReactNode;
  isOwner: boolean;
}) {
  const [tab, setTab] = useState<PropertyTab>("overview");

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {photosSection}

        {/* Mobile Section Tabs (no location map; colourful high-visibility buttons) */}
        <div className="grid grid-cols-2 gap-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition shadow-xs ${
              tab === "overview"
                ? "border-[#0F172A] bg-[#0F172A] text-white shadow-sm"
                : "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("enquiry")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition shadow-xs ${
              tab === "enquiry"
                ? "border-emerald-700 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
                : "border-[#9A7B4F] bg-gradient-to-r from-[#9A7B4F] to-[#B6915D] text-white hover:opacity-95"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            <span>{isOwner ? "Manage Listing" : "Enquire / WhatsApp"}</span>
          </button>
        </div>

        {/* Desktop shows Overview; Mobile shows selected tab */}
        <div className={tab === "overview" ? "block" : "hidden lg:block"}>
          {overviewSection}
        </div>
        <div className={tab === "enquiry" ? "block lg:hidden" : "hidden"}>
          {enquirySection}
        </div>
      </div>

      {/* Desktop Sticky Right Column */}
      <div id="enquiry-desk" className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-24">{enquirySection}</div>
      </div>
    </div>
  );
}
