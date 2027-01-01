"use client";

import React, { useState } from "react";
import { Building2, MapPin, MessageSquare } from "lucide-react";

type PropertyTab = "overview" | "enquiry" | "map";

export function PropertyDetailTabs({
  photosSection,
  overviewSection,
  mapSection,
  enquirySection,
  isOwner,
}: {
  photosSection: React.ReactNode;
  overviewSection: React.ReactNode;
  mapSection: React.ReactNode;
  enquirySection: React.ReactNode;
  isOwner: boolean;
}) {
  const [tab, setTab] = useState<PropertyTab>("overview");

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {photosSection}

        {/* Mobile Section Tabs (colourful high-visibility buttons) */}
        <div className="grid grid-cols-3 gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition shadow-xs ${
              tab === "overview"
                ? "border-[#0F172A] bg-[#0F172A] text-white shadow-sm"
                : "border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("enquiry")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition shadow-xs ${
              tab === "enquiry"
                ? "border-emerald-700 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
                : "border-[#9A7B4F] bg-gradient-to-r from-[#9A7B4F] to-[#B6915D] text-white hover:opacity-95"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            <span>{isOwner ? "Manage" : "Enquire"}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("map")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition shadow-xs ${
              tab === "map"
                ? "border-indigo-700 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm"
                : "border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
            }`}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>Location</span>
          </button>
        </div>

        {/* Desktop shows Overview + Map; Mobile shows selected tab */}
        <div className={tab === "overview" ? "block" : "hidden lg:block"}>
          {overviewSection}
        </div>
        <div className={tab === "map" ? "block" : "hidden lg:block"}>
          {mapSection}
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
