"use client";

import React, { useState } from "react";
import { Bell, Building2, Check, Heart, MessageCircle, Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/format/currency";
import type { BuilderProjectMatch, MatchResult } from "@/lib/matching/scoreEngine";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface LikedPropertySummary {
  propertyId: string;
  publicListingId: string;
  title: string;
  locality: string;
  city: string;
  askingPrice: number;
  requirementCode: string | null;
}

export interface AdminRequirementRow {
  id: string;
  requirement_code: string;
  type: "buyer" | "tenant";
  preferred_city: string;
  preferred_locality: string | null;
  budget_max: number;
  property_category: string;
  bedrooms: number | null;
  status: string;
  isByRexAi?: boolean;
  customerId?: string;
  customerName?: string;
  customerPhone?: string | null;
  customerContact?: string | null;
  likedProperties?: LikedPropertySummary[];
  suggestedMatches?: MatchResult[];
  builderMatches?: BuilderProjectMatch[];
}

function toWaDigits(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function AdminMatchingClient({
  requirements,
}: {
  requirements: AdminRequirementRow[];
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [matchesByReq, setMatchesByReq] = useState<Record<string, MatchResult[]>>(() => {
    const initial: Record<string, MatchResult[]> = {};
    for (const r of requirements) {
      if (r.suggestedMatches) initial[r.id] = r.suggestedMatches;
    }
    return initial;
  });
  const [pushedKeys, setPushedKeys] = useState<Record<string, boolean>>({});
  const [pushingKey, setPushingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pushToClient(params: {
    pushKey: string;
    customerId?: string;
    requirementCode: string;
    refCode: string;
    locality: string;
    city: string;
    priceLabel: string;
    kind: "property" | "builder_project";
    propertyId?: string;
  }) {
    if (!params.customerId) return;
    setError(null);
    setPushingKey(params.pushKey);
    try {
      const res = await fetch("/api/admin/matching/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to push alert.");
      setPushedKeys((prev) => ({ ...prev, [params.pushKey]: true }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to push to client.");
    } finally {
      setPushingKey(null);
    }
  }

  async function runMatch(req: AdminRequirementRow) {
    setError(null);
    setBusyId(req.id);
    try {
      const res = await fetch("/api/admin/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirementType: req.type,
          requirementId: req.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Matching failed.");
      setMatchesByReq((prev) => ({ ...prev, [req.id]: json.matches || [] }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run matching.");
    } finally {
      setBusyId(null);
    }
  }

  if (requirements.length === 0) {
    return (
      <EmptyState
        icon={<Sparkles className="h-6 w-6" />}
        title="No requirements submitted yet"
        description="Buyer and tenant requirements will appear here for automated matching."
      />
    );
  }

  return (
    <div className="space-y-4">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {requirements.map((req) => {
        const matches = matchesByReq[req.id];
        const liked = req.likedProperties ?? [];
        return (
          <Card key={req.id}>
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-600">
                      {req.requirement_code}
                    </span>
                    <Badge variant="bronze">{req.type}</Badge>
                    <Badge variant="neutral">{req.status}</Badge>
                    {req.isByRexAi && (
                      <Badge variant="navy">✨ By REX AI</Badge>
                    )}
                    {liked.length > 0 && (
                      <Badge variant="danger">
                        <Heart className="h-3 w-3 fill-rose-600 text-rose-600" />
                        {liked.length} Liked
                      </Badge>
                    )}
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {req.preferred_locality
                      ? `${req.preferred_locality}, ${req.preferred_city}`
                      : req.preferred_city}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Customer:</strong> {req.customerName || "Customer"}
                    {req.customerContact ? ` (${req.customerContact})` : ""} •{" "}
                    Max Budget: {formatPrice(Number(req.budget_max))} • Category:{" "}
                    {req.property_category.replace("_", " ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      [
                        `🔥 *New Verified ${req.type === "tenant" ? "Tenant" : "Buyer"} Requirement (${req.requirement_code})*`,
                        `📍 Location: ${req.preferred_locality ? `${req.preferred_locality}, ${req.preferred_city}` : req.preferred_city}`,
                        `🏠 Type: ${req.bedrooms ? `${req.bedrooms} BHK ` : ""}${req.property_category.replace(/_/g, " ")}`,
                        `💰 Max Budget: ${formatPrice(Number(req.budget_max))}${req.type === "tenant" ? "/mo" : ""}`,
                        "",
                        "Have a matching property? Submit on REX:",
                        "https://royalestateconnect.vercel.app/dashboard/properties/submit",
                      ].join("\n")
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Broadcast to Brokers
                  </a>
                  <Button
                    size="sm"
                    isLoading={busyId === req.id}
                    leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                    onClick={() => runMatch(req)}
                  >
                    Save / Refresh Matches
                  </Button>
                </div>
              </div>

              {/* FIRST: Customer Liked / Shortlisted Properties */}
              {liked.length > 0 && (
                <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-800">
                    <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                    Customer Liked / Shortlisted ({liked.length})
                  </p>
                  {liked.map((lp) => (
                    <div
                      key={lp.propertyId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200/80 bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-slate-800">
                          {lp.publicListingId}
                        </span>{" "}
                        — <strong>{lp.title}</strong> ({lp.locality}, {lp.city}) •{" "}
                        {formatPrice(lp.askingPrice)}
                      </div>
                      <Badge variant="danger">Customer Liked</Badge>
                    </div>
                  ))}
                </div>
              )}

              {/* SECOND: Automated Suggestions */}
              {matches && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Suggested Matches ({matches.length})
                  </p>
                  {matches.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No published properties scored 30+ for this requirement.
                    </p>
                  ) : (
                    matches.map((m) => {
                      const pushKey = `${req.id}-prop-${m.propertyId}`;
                      const priceLabel = formatPrice(m.askingPrice);
                      const waDigits = toWaDigits(req.customerPhone);
                      const waTeaser = encodeURIComponent(
                        [
                          `Hello ${req.customerName || ""},`,
                          `We found a verified option matching your requirement (${req.requirement_code}):`,
                          `📍 Locality: ${m.locality}, ${m.city}`,
                          `💰 Price: ${priceLabel}`,
                          `🔖 Ref Code: ${m.publicListingId}`,
                          "",
                          "Reply YES or book your priority site visit slot through REX:",
                          "https://royalestateconnect.vercel.app/dashboard/site-visits",
                        ].join("\n")
                      );
                      return (
                        <div
                          key={m.propertyId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-mono font-semibold text-slate-700">
                              {m.publicListingId}
                            </span>{" "}
                            — <strong>{m.title}</strong> ({m.locality}, {m.city}) •{" "}
                            {priceLabel}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={m.score >= 70 ? "success" : "warning"}>
                              Match Score: {m.score}/100
                            </Badge>
                            {req.customerId && (
                              <button
                                type="button"
                                disabled={pushingKey === pushKey || pushedKeys[pushKey]}
                                onClick={() =>
                                  pushToClient({
                                    pushKey,
                                    customerId: req.customerId,
                                    requirementCode: req.requirement_code,
                                    refCode: m.publicListingId,
                                    locality: m.locality,
                                    city: m.city,
                                    priceLabel,
                                    kind: "property",
                                    propertyId: m.propertyId,
                                  })
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                              >
                                {pushedKeys[pushKey] ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    Pushed
                                  </>
                                ) : (
                                  <>
                                    <Bell className="h-3 w-3 text-[#9A7B4F]" />
                                    Push Alert
                                  </>
                                )}
                              </button>
                            )}
                            <a
                              href={
                                waDigits
                                  ? `https://wa.me/${waDigits}?text=${waTeaser}`
                                  : `https://wa.me/?text=${waTeaser}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3 w-3" />
                              Masked Teaser
                            </a>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* THIRD: Builder & CP Inventory Suggestions (Masked Push) */}
              {req.builderMatches && req.builderMatches.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7D613B]">
                    <Building2 className="h-3.5 w-3.5 text-[#9A7B4F]" />
                    Builder &amp; CP Project Matches ({req.builderMatches.length})
                  </p>
                  {req.builderMatches.map((bm) => {
                    const pushKey = `${req.id}-prj-${bm.projectId}`;
                    const priceLabel = bm.startingPrice
                      ? `From ${formatPrice(bm.startingPrice)}`
                      : bm.unitSummary;
                    const waDigits = toWaDigits(req.customerPhone);
                    const waTeaser = encodeURIComponent(
                      [
                        `Hello ${req.customerName || ""},`,
                        `We have a verified new project option matching your requirement (${req.requirement_code}):`,
                        `📍 Locality: ${bm.locality}, ${bm.city}`,
                        `🏢 Specs: ${bm.unitSummary}`,
                        bm.startingPrice
                          ? `💰 Starting: ${formatPrice(bm.startingPrice)}`
                          : null,
                        `🔖 REX Ref: ${bm.projectCode}`,
                        "",
                        "Reply YES to book a guided priority site visit with REX (exact location shared upon visit confirmation):",
                        "https://royalestateconnect.vercel.app/dashboard/site-visits",
                      ]
                        .filter(Boolean)
                        .join("\n")
                    );
                    return (
                      <div
                        key={bm.projectId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#9A7B4F]/30 bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-800">
                            {bm.projectCode}
                          </span>{" "}
                          — <strong>{bm.projectName}</strong> ({bm.locality}) &bull;{" "}
                          {priceLabel}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="bronze">{bm.score}/100 Match</Badge>
                          {req.customerId && (
                            <button
                              type="button"
                              disabled={pushingKey === pushKey || pushedKeys[pushKey]}
                              onClick={() =>
                                pushToClient({
                                  pushKey,
                                  customerId: req.customerId,
                                  requirementCode: req.requirement_code,
                                  refCode: bm.projectCode,
                                  locality: bm.locality,
                                  city: bm.city,
                                  priceLabel,
                                  kind: "builder_project",
                                })
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                            >
                              {pushedKeys[pushKey] ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600" />
                                  Pushed
                                </>
                              ) : (
                                <>
                                  <Bell className="h-3 w-3 text-[#9A7B4F]" />
                                  Push Masked Alert
                                </>
                              )}
                            </button>
                          )}
                          <a
                            href={
                              waDigits
                                ? `https://wa.me/${waDigits}?text=${waTeaser}`
                                : `https://wa.me/?text=${waTeaser}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                          >
                            <MessageCircle className="h-3 w-3 text-[#E5C99B]" />
                            Masked WhatsApp Teaser
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
