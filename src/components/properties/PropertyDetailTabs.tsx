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

        {/* Mobile Section Tabs (keeps Enquiry Form 1 tap away without scrolling down) */}
        <div className="flex flex-wrap gap-2 lg:hidden">
          {[
            { key: "overview" as const, label: "Overview", icon: Building2 },
            {
              key: "enquiry" as const,
              label: isOwner ? "Manage Listing" : "Send Enquiry / WhatsApp",
              icon: MessageSquare,
            },
            { key: "map" as const, label: "Location Map", icon: MapPin },
          ].map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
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
