"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, Sparkles } from "lucide-react";
import { CATEGORY_LABELS, formatPrice } from "@/lib/format/currency";
import type { MatchResult } from "@/lib/matching/scoreEngine";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LikePropertyButton } from "@/components/marketplace/LikePropertyButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormFields";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface RequirementItem {
  id: string;
  requirement_code: string;
  type: "buyer" | "tenant";
  preferred_city: string;
  preferred_locality: string | null;
  budget_max: number;
  property_category: string;
  status: string;
  created_at: string;
  matches: MatchResult[];
}

export function RequirementsClient({
  items,
  likedPropertyIds = [],
}: {
  items: RequirementItem[];
  likedPropertyIds?: string[];
}) {
  const likedSet = new Set(likedPropertyIds);
  const router = useRouter();
  const [requirementType, setRequirementType] = useState<"buyer" | "tenant">("buyer");
  const [preferredCity, setPreferredCity] = useState("Ahmedabad");
  const [preferredLocality, setPreferredLocality] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [propertyCategory, setPropertyCategory] = useState("residential_apartment");
  const [bedrooms, setBedrooms] = useState("3");
  const [minAreaSqft, setMinAreaSqft] = useState("");
  const [timeline, setTimeline] = useState("Within 3 Months");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{
    code: string;
    matchesCount: number;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirementType,
          preferredCity,
          preferredLocality,
          budgetMax: Number(budgetMax),
          propertyCategory,
          bedrooms: bedrooms ? Number(bedrooms) : null,
          minAreaSqft: minAreaSqft ? Number(minAreaSqft) : null,
          timeline,
          additionalNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to submit requirement.");
      setCreatedInfo({
        code: json.requirementCode,
        matchesCount: json.matchesCount ?? 0,
      });
      setPreferredLocality("");
      setBudgetMax("");
      setAdditionalNotes("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error submitting requirement.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle>Submit Property Requirement</CardTitle>
            <CardDescription>
              Your identity remains confidential. Matching public-safe listings appear automatically below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            {createdInfo && (
              <AlertBanner variant="success">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Requirement <strong className="font-mono">{createdInfo.code}</strong> saved!{" "}
                    {createdInfo.matchesCount > 0
                      ? `${createdInfo.matchesCount} matching listing(s) found.`
                      : "Admin will notify you when matching inventory is listed."}
                  </span>
                </span>
              </AlertBanner>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <Select
                label="Requirement Type"
                value={requirementType}
                onChange={(e) => setRequirementType(e.target.value as "buyer" | "tenant")}
              >
                <option value="buyer">Buy Property</option>
                <option value="tenant">Rent / Lease Property</option>
              </Select>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Preferred City"
                  required
                  placeholder="e.g., Ahmedabad"
                  value={preferredCity}
                  onChange={(e) => setPreferredCity(e.target.value)}
                />
                <Input
                  label="Preferred Locality"
                  placeholder="e.g., Juhapura, Sarkhej"
                  value={preferredLocality}
                  onChange={(e) => setPreferredLocality(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Max Budget (INR)"
                  type="number"
                  min={1}
                  required
                  placeholder="e.g., 7500000"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                />
                <Select
                  label="Property Category"
                  value={propertyCategory}
                  onChange={(e) => setPropertyCategory(e.target.value)}
                >
                  {Object.entries(CATEGORY_LABELS).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Bedrooms"
                  type="number"
                  min={0}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                />
                <Input
                  label="Min Area (sq.ft.)"
                  type="number"
                  min={1}
                  value={minAreaSqft}
                  onChange={(e) => setMinAreaSqft(e.target.value)}
                />
              </div>
              <Input
                label="Purchase / Rental Timeline"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
              />
              <Textarea
                label="Additional Requirements"
                rows={2}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
              />
              <Button type="submit" className="w-full" isLoading={loading}>
                Submit Requirement
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <h2 className="text-lg font-semibold text-slate-900">
          My Requirements &amp; Matched Listings
        </h2>
        {items.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title="No requirements submitted yet"
            description="Submit a buy or rent requirement to see matching public-safe listings automatically."
          />
        ) : (
          items.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        {item.requirement_code}
                      </span>
                      <Badge variant="bronze">{item.type}</Badge>
                      <Badge variant={item.matches.length > 0 ? "success" : "warning"}>
                        {item.matches.length > 0
                          ? `${item.matches.length} matched`
                          : item.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.preferred_locality
                        ? `${item.preferred_locality}, ${item.preferred_city}`
                        : item.preferred_city}
                    </p>
                    <p className="text-xs text-slate-500">
                      Up to {formatPrice(Number(item.budget_max))} •{" "}
                      {CATEGORY_LABELS[item.property_category as keyof typeof CATEGORY_LABELS] ||
                        item.property_category}
                    </p>
                  </div>
                </div>

                {item.matches.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Matching Properties (Owner Identity Protected)
                    </p>
                    {item.matches.map((m) => (
                      <div
                        key={m.propertyId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-700">
                            {m.publicListingId}
                          </span>{" "}
                          — <strong>{m.title}</strong> ({m.locality}, {m.city}) •{" "}
                          {formatPrice(m.askingPrice)}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={m.score >= 70 ? "success" : "warning"}>
                            {m.score}% match
                          </Badge>
                          <LikePropertyButton
                            propertyId={m.propertyId}
                            requirementCode={item.requirement_code}
                            initialLiked={likedSet.has(m.propertyId)}
                          />
                          <Link
                            href={`/properties/${m.propertyId}`}
                            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                          >
                            View Property
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
