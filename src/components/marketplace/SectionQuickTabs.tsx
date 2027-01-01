"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, ClipboardList, PlusCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { AlertBanner } from "@/components/ui/States";

type SectionTab = "browse" | "requirement" | "list";

export function SectionQuickTabs({
  defaultIntent = "sale",
  sectionTitle,
  children,
}: {
  defaultIntent?: "sale" | "rent";
  sectionTitle: string;
  children: React.ReactNode;
}) {
  const [tab, setTab] = useState<SectionTab>("browse");
  const [city, setCity] = useState("Ahmedabad");
  const [locality, setLocality] = useState("");
  const [budgetMax, setBudgetMax] = useState(
    defaultIntent === "rent" ? "20000" : "6000000"
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleQuickRequirement(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirementType: defaultIntent === "rent" ? "tenant" : "buyer",
          preferredCity: city.trim() || "Ahmedabad",
          preferredLocality: locality.trim() || null,
          budgetMax: Number(budgetMax) || (defaultIntent === "rent" ? 20000 : 6000000),
          propertyCategory: "residential_apartment",
          timeline: "immediate",
          additionalNotes: notes.trim() || `Submitted from ${sectionTitle} section`,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        requirementCode?: string;
      };
      if (res.status === 401) {
        setErr("Please sign in first to save your requirement and receive live match alerts.");
        return;
      }
      if (!res.ok) {
        setErr(json.error || "Unable to submit requirement.");
        return;
      }
      setMsg(
        `Requirement ${json.requirementCode || ""} submitted! Our matching engine & team will notify you with verified options.`
      );
      setLocality("");
      setNotes("");
    } catch {
      setErr("Network error while submitting requirement.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {[
          { key: "browse" as const, label: "Browse Listings", icon: Search },
          {
            key: "requirement" as const,
            label: "Post Requirement (Free)",
            icon: ClipboardList,
          },
          {
            key: "list" as const,
            label: "List Property (0% Brokerage)",
            icon: PlusCircle,
          },
        ].map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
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

      {tab === "browse" && children}

      {tab === "requirement" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Post {defaultIntent === "rent" ? "Rental" : "Purchase"} Requirement Free
            </CardTitle>
            <CardDescription>
              Share your preferred locality and budget inside {sectionTitle} — we match
              verified listings with zero spam calls.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {err && (
              <AlertBanner variant="error">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{err}</span>
                  <Link
                    href="/login?redirectTo=/dashboard/requirements"
                    className="font-semibold underline"
                  >
                    Sign In &rarr;
                  </Link>
                </div>
              </AlertBanner>
            )}
            {msg && <AlertBanner variant="success">{msg}</AlertBanner>}

            <form onSubmit={handleQuickRequirement} className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Preferred Locality
                </label>
                <input
                  type="text"
                  placeholder="e.g., Juhapura, Sarkhej"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Max Budget (₹)
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Requirement Details (BHK, size, or notes — no phone numbers)
                </label>
                <input
                  type="text"
                  placeholder="e.g., 3 BHK family flat with covered parking"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-3">
                <Link
                  href="/dashboard/requirements"
                  className="text-xs font-semibold text-[#9A7B4F] hover:underline"
                >
                  Open full requirement form &rarr;
                </Link>
                <Button type="submit" size="sm" isLoading={submitting}>
                  Submit Requirement Free
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === "list" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-[#9A7B4F]" />
              List Property Free — 0% Seller Brokerage
            </CardTitle>
            <CardDescription>
              Your phone number and exact address stay hidden from the public. Publish
              in 2 minutes or let REX AI fill it for you.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/properties/submit"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <PlusCircle className="h-4 w-4" />
              Open Property Listing Form &rarr;
            </Link>
            <Link
              href="/register?role=owner"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              New Owner? Register Free
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
