"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { formatPrice } from "@/lib/format/currency";
import type { MatchResult } from "@/lib/matching/scoreEngine";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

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
  suggestedMatches?: MatchResult[];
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
  const [error, setError] = useState<string | null>(null);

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
        return (
          <Card key={req.id}>
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-600">
                      {req.requirement_code}
                    </span>
                    <Badge variant="bronze">{req.type}</Badge>
                    <Badge variant="neutral">{req.status}</Badge>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {req.preferred_locality
                      ? `${req.preferred_locality}, ${req.preferred_city}`
                      : req.preferred_city}
                  </p>
                  <p className="text-xs text-slate-500">
                    Max Budget: {formatPrice(Number(req.budget_max))} • Category:{" "}
                    {req.property_category.replace("_", " ")}
                  </p>
                </div>

                  <Button
                  size="sm"
                  isLoading={busyId === req.id}
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={() => runMatch(req)}
                >
                  Save / Refresh Matches
                </Button>
              </div>

              {matches && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Top Matches ({matches.length})
                  </p>
                  {matches.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No published properties scored 30+ for this requirement.
                    </p>
                  ) : (
                    matches.map((m) => (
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
                        <Badge variant={m.score >= 70 ? "success" : "warning"}>
                          Match Score: {m.score}/100
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
