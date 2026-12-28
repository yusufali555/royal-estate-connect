"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  ExternalLink,
  Flame,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import type {
  LocalityIntelligence,
  PriceOutlierAlert,
} from "@/lib/intelligence/market";
import { formatPrice } from "@/lib/format/currency";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export interface FieldRateNote {
  id: string;
  created_at: string;
  city: string;
  locality: string;
  intent: "sale" | "rent";
  category: string;
  rate_summary: string;
  demand_level: string;
  notes: string;
}

interface AdminIntelligenceClientProps {
  localities: LocalityIntelligence[];
  priceOutliers: PriceOutlierAlert[];
  initialNotes: FieldRateNote[];
}

type SortMode = "demand" | "requirements" | "fastest" | "sale_rate";

export function AdminIntelligenceClient({
  localities,
  priceOutliers,
  initialNotes,
}: AdminIntelligenceClientProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("demand");
  const [notes, setNotes] = useState<FieldRateNote[]>(initialNotes);

  // Field Note Form State
  const [city, setCity] = useState("Ahmedabad");
  const [locality, setLocality] = useState("");
  const [intent, setIntent] = useState<"sale" | "rent">("sale");
  const [category, setCategory] = useState("Residential");
  const [rateSummary, setRateSummary] = useState("");
  const [demandLevel, setDemandLevel] = useState<"high" | "medium" | "low">("high");
  const [noteDetails, setNoteDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const topDemand = useMemo(
    () =>
      [...localities].sort((a, b) => b.demandScore - a.demandScore)[0] ?? null,
    [localities]
  );

  const topRequirements = useMemo(
    () =>
      [...localities].sort((a, b) => b.totalReqCount - a.totalReqCount)[0] ?? null,
    [localities]
  );

  const fastestClosing = useMemo(
    () =>
      localities
        .filter((l) => l.avgDaysToClose !== null)
        .sort((a, b) => (a.avgDaysToClose ?? 999) - (b.avgDaysToClose ?? 999))[0] ??
      null,
    [localities]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = q
      ? localities.filter(
          (l) =>
            l.locality.toLowerCase().includes(q) || l.city.toLowerCase().includes(q)
        )
      : localities;

    return [...base].sort((a, b) => {
      if (sortBy === "requirements") return b.totalReqCount - a.totalReqCount;
      if (sortBy === "fastest") {
        return (a.avgDaysToClose ?? 9999) - (b.avgDaysToClose ?? 9999);
      }
      if (sortBy === "sale_rate") {
        return (b.saleAvgPrice ?? 0) - (a.saleAvgPrice ?? 0);
      }
      return b.demandScore - a.demandScore;
    });
  }, [localities, search, sortBy]);

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city,
          locality,
          intent,
          category,
          rateSummary,
          demandLevel,
          notes: noteDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Failed to save note.");
        return;
      }
      const meta = data.note.metadata as Record<string, string>;
      setNotes((prev) => [
        {
          id: data.note.id,
          created_at: data.note.created_at,
          city: meta.city || city,
          locality: meta.locality || locality,
          intent: meta.intent === "rent" ? "rent" : "sale",
          category: meta.category || category,
          rate_summary: meta.rate_summary || rateSummary,
          demand_level: meta.demand_level || demandLevel,
          notes: meta.notes || "",
        },
        ...prev,
      ]);
      setLocality("");
      setRateSummary("");
      setNoteDetails("");
    } catch {
      setSaveError("Network error while saving note.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* KPI Highlights */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tracked Localities
              </p>
              <BarChart3 className="h-4 w-4 text-[#9A7B4F]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{localities.length}</p>
            <p className="mt-1 text-xs text-slate-500">Live from properties &amp; requirements</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Highest Demand Area
              </p>
              <Flame className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-xl font-bold text-slate-900">
              {topDemand ? topDemand.locality : "No data yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {topDemand
                ? `Demand Score ${topDemand.demandScore} (${topDemand.enquiriesCount} enq, ${topDemand.siteVisitsCount} visits)`
                : "Appears as activity grows"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Most Requirements
              </p>
              <Sparkles className="h-4 w-4 text-[#9A7B4F]" />
            </div>
            <p className="mt-2 text-xl font-bold text-slate-900">
              {topRequirements && topRequirements.totalReqCount > 0
                ? topRequirements.locality
                : "No requirements yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {topRequirements && topRequirements.totalReqCount > 0
                ? `${topRequirements.totalReqCount} active buyer/tenant requests`
                : "Submitted requirements rank here"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Fastest Closing Area
              </p>
              <Zap className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-xl font-bold text-slate-900">
              {fastestClosing ? fastestClosing.locality : "No closed deals yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {fastestClosing
                ? `Avg ${fastestClosing.avgDaysToClose} day(s) to close (${fastestClosing.closedDealsCount} closed)`
                : "Tracks when listings mark Sold/Rented"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Price Alerts: Too High / Too Low Listings */}
      <Card className="border-amber-200/90 bg-amber-50/20">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Price Alerts: Too High / Too Low Listings
              </CardTitle>
              <CardDescription>
                Listings priced 35%+ above or below their locality average (compared by ₹/sq.ft., ₹/sq.yd., or asking price when 2+ comparables exist).
              </CardDescription>
            </div>
            <Badge variant={priceOutliers.length > 0 ? "warning" : "neutral"}>
              {priceOutliers.length} Flagged
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {priceOutliers.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">
              No outlier listings detected right now. Whenever a broker or owner posts a property far above or below the locality average, it will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2.5">
              {priceOutliers.map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="bronze">{alert.publicListingId}</Badge>
                      <Badge
                        variant={
                          alert.direction === "too_high" ? "danger" : "warning"
                        }
                      >
                        {alert.direction === "too_high"
                          ? `Too High (+${alert.percentDiff}%)`
                          : `Too Low (${alert.percentDiff}%)`}
                      </Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {alert.locality}, {alert.city} &bull;{" "}
                        {alert.intent === "rent" ? "Rent" : "Sale"}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {alert.title}
                    </p>
                    <p className="text-xs text-slate-600">
                      Listed:{" "}
                      <span className="font-semibold text-slate-900">
                        {formatPrice(alert.askingPrice)}
                        {alert.intent === "rent" ? "/mo" : ""}
                      </span>{" "}
                      &bull; {alert.reason} (Locality Avg:{" "}
                      {alert.metricLabel === "Asking Price"
                        ? formatPrice(alert.localityAvg)
                        : `₹${alert.localityAvg.toLocaleString("en-IN")} ${alert.metricLabel}`}
                      )
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/properties/${alert.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Inspect <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Locality Intelligence Table */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#9A7B4F]" />
                Locality Rates, Demand &amp; Closing Speed
              </CardTitle>
              <CardDescription>
                90-day time-weighted rates &amp; live intelligence from listings, requirements, enquiries, visits, and likes.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter locality or city..."
                  className="rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                />
              </div>
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {(
                  [
                    { id: "demand", label: "High Demand" },
                    { id: "requirements", label: "Most Reqs" },
                    { id: "fastest", label: "Fastest Close" },
                    { id: "sale_rate", label: "Sale Rate" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSortBy(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      sortBy === tab.id
                        ? "bg-[#0F172A] text-white"
                        : "text-slate-600 hover:bg-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No locality data matches your filter yet. As properties, enquiries, and requirements are added, intelligence appears here automatically.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Locality</th>
                    <th className="py-3 pr-4">Sale Rate (Avg &amp; Range)</th>
                    <th className="py-3 pr-4">Rent Rate (Avg &amp; Range)</th>
                    <th className="py-3 pr-4">Requirements</th>
                    <th className="py-3 pr-4">Demand Activity</th>
                    <th className="py-3">Closing Speed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((row) => (
                    <tr key={row.key} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4 align-top">
                        <p className="font-semibold text-slate-900">{row.locality}</p>
                        <p className="text-[11px] text-slate-500">{row.city}</p>
                        {row.supplyGap > 0 && (
                          <Badge variant="warning" className="mt-1">
                            Need +{row.supplyGap} Supply
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        {row.saleAvgPrice ? (
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-slate-900">
                                {formatPrice(row.saleAvgPrice)}
                              </p>
                              {row.saleTrendPct !== null && row.saleTrendPct !== 0 && (
                                <Badge
                                  variant={row.saleTrendPct > 0 ? "success" : "warning"}
                                >
                                  {row.saleTrendPct > 0
                                    ? `↑ +${row.saleTrendPct}%`
                                    : `↓ ${row.saleTrendPct}%`}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {row.saleMinPrice !== row.saleMaxPrice &&
                              row.saleMinPrice &&
                              row.saleMaxPrice
                                ? `${formatPrice(row.saleMinPrice)} – ${formatPrice(row.saleMaxPrice)}`
                                : `${row.activeSaleCount} active sale`}
                            </p>
                            {row.saleAvgPerSqFt && (
                              <p className="text-[11px] font-medium text-[#7D613B]">
                                ~₹{row.saleAvgPerSqFt.toLocaleString("en-IN")}/sq.ft.
                              </p>
                            )}
                            {row.saleAvgPerSqYd && (
                              <p className="text-[11px] font-medium text-[#7D613B]">
                                ~₹{row.saleAvgPerSqYd.toLocaleString("en-IN")}/sq.yd.
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        {row.rentAvgPrice ? (
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-slate-900">
                                {formatPrice(row.rentAvgPrice)}/mo
                              </p>
                              {row.rentTrendPct !== null && row.rentTrendPct !== 0 && (
                                <Badge
                                  variant={row.rentTrendPct > 0 ? "success" : "warning"}
                                >
                                  {row.rentTrendPct > 0
                                    ? `↑ +${row.rentTrendPct}%`
                                    : `↓ ${row.rentTrendPct}%`}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {row.activeRentCount} active rent
                            </p>
                            {row.rentAvgPerSqFt && (
                              <p className="text-[11px] font-medium text-[#7D613B]">
                                ~₹{row.rentAvgPerSqFt.toLocaleString("en-IN")}/sq.ft.
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        <p className="font-semibold text-slate-900">
                          {row.totalReqCount} total
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.buyerReqCount} buy &bull; {row.tenantReqCount} rent
                        </p>
                        {row.avgBuyerBudgetMax && (
                          <p className="text-[11px] text-slate-500">
                            Avg Buy Max: {formatPrice(row.avgBuyerBudgetMax)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        <p className="font-semibold text-slate-900">
                          Score: {row.demandScore}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.enquiriesCount} enq &bull; {row.siteVisitsCount} visits &bull;{" "}
                          {row.likesCount} likes
                        </p>
                      </td>
                      <td className="py-3.5 align-top">
                        {row.avgDaysToClose !== null ? (
                          <div>
                            <Badge variant="success">{row.avgDaysToClose} day(s) avg</Badge>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {row.closedDealsCount} closed
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">No closes yet</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Field Market Rate Notes */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Log Field Market Rate</CardTitle>
            <CardDescription>
              Save offline rates you hear from brokers/owners (e.g. Juhapura 3BHK rate or Sarkhej plot rate).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveNote} className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (Ahmedabad)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                  required
                />
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Locality (e.g. Juhapura)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                  required
                />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <select
                  value={intent}
                  onChange={(e) => setIntent(e.target.value as "sale" | "rent")}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                >
                  <option value="sale">Sale Rate</option>
                  <option value="rent">Rent Rate</option>
                </select>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Type (3BHK / Plot)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                />
                <select
                  value={demandLevel}
                  onChange={(e) =>
                    setDemandLevel(e.target.value as "high" | "medium" | "low")
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                >
                  <option value="high">High Demand</option>
                  <option value="medium">Medium Demand</option>
                  <option value="low">Low Demand</option>
                </select>
              </div>
              <input
                type="text"
                value={rateSummary}
                onChange={(e) => setRateSummary(e.target.value)}
                placeholder="Going Rate (e.g. ₹4,200/sq.ft. or ₹22k-26k/mo)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                required
              />
              <textarea
                rows={2}
                value={noteDetails}
                onChange={(e) => setNoteDetails(e.target.value)}
                placeholder="Optional field insight (e.g. Deals closing in 15 days near main road)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
              />
              {saveError && <p className="text-xs text-red-600">{saveError}</p>}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Market Rate Note"}
              </button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Saved Field Intelligence Notes</CardTitle>
            <CardDescription>
              Permanent log of local broker rates &amp; observations saved by your team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {notes.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No field notes logged yet. Add your first locality rate note on the left.
              </p>
            ) : (
              <div className="space-y-3">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {n.locality}, {n.city}
                        </span>
                        <Badge variant="bronze">
                          {n.intent === "rent" ? "Rent" : "Sale"} &bull; {n.category}
                        </Badge>
                        <Badge
                          variant={
                            n.demand_level === "high"
                              ? "success"
                              : n.demand_level === "low"
                                ? "neutral"
                                : "warning"
                          }
                        >
                          {n.demand_level} demand
                        </Badge>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(n.created_at).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-800">
                      Rate: {n.rate_summary}
                    </p>
                    {n.notes && (
                      <p className="mt-1 text-xs text-slate-600">{n.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
