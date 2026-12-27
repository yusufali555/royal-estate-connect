"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, CheckCircle2 } from "lucide-react";
import {
  calculateBrokerageSplits,
  type BrokerageSplitMode,
} from "@/lib/brokerage/calculator";
import { formatPrice } from "@/lib/format/currency";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/FormFields";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface AdminDealRow {
  id: string;
  deal_code: string;
  title: string;
  city: string;
  status: string;
  agreements: {
    id: string;
    agreement_code: string;
    agreement_type: string;
    total_agreed_brokerage: number;
    status: string;
    allocations: {
      id: string;
      participant_label: string;
      share_percentage: number;
      allocated_amount: number;
      settled_amount: number;
      settlement_status: string;
    }[];
  }[];
}

export function AdminDealsClient({ deals }: { deals: AdminDealRow[] }) {
  const router = useRouter();
  const [selectedDealId, setSelectedDealId] = useState(deals[0]?.id || "");
  const [mode, setMode] = useState<BrokerageSplitMode>("two_party");
  const [totalBrokerage, setTotalBrokerage] = useState("100000");
  const [customPlatformPct, setCustomPlatformPct] = useState("40");
  const [customPartnerPct, setCustomPartnerPct] = useState("60");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const preview = useMemo(() => {
    const total = Number(totalBrokerage);
    if (!total || total <= 0) return { error: "Enter a valid brokerage amount.", rows: [] };
    try {
      const customParticipants =
        mode === "custom_percentage"
          ? [
              { label: "Platform", isPlatform: true, percentage: Number(customPlatformPct) },
              { label: "Partner", isPlatform: false, percentage: Number(customPartnerPct) },
            ]
          : mode === "fixed_fee"
            ? [
                {
                  label: "Platform",
                  isPlatform: true,
                  fixedAmount: Math.round(total * 0.5),
                },
                {
                  label: "Partner",
                  isPlatform: false,
                  fixedAmount: total - Math.round(total * 0.5),
                },
              ]
            : undefined;

      return {
        error: null,
        rows: calculateBrokerageSplits(mode, total, customParticipants),
      };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Invalid split",
        rows: [],
      };
    }
  }, [mode, totalBrokerage, customPlatformPct, customPartnerPct]);

  async function handleCreateAgreement(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDealId) return;
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const total = Number(totalBrokerage);
      const customParticipants =
        mode === "custom_percentage"
          ? [
              { label: "Platform", isPlatform: true, percentage: Number(customPlatformPct) },
              { label: "Partner", isPlatform: false, percentage: Number(customPartnerPct) },
            ]
          : mode === "fixed_fee"
            ? [
                { label: "Platform", isPlatform: true, fixedAmount: Math.round(total * 0.5) },
                {
                  label: "Partner",
                  isPlatform: false,
                  fixedAmount: total - Math.round(total * 0.5),
                },
              ]
            : undefined;

      const res = await fetch("/api/admin/brokerage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_agreement",
          dealId: selectedDealId,
          mode,
          totalAgreedBrokerage: total,
          customParticipants,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create agreement.");
      setSuccessMsg(`Agreement ${json.agreementCode} created and logged.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creating agreement.");
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(dealId: string, dealStatus: string) {
    setError(null);
    await fetch("/api/admin/brokerage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_deal_status", dealId, dealStatus }),
    });
    router.refresh();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Brokerage Calculator */}
      <div className="lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-[#9A7B4F]" />
              Brokerage Calculation Engine
            </CardTitle>
            <CardDescription>
              Exact-decimal splits guaranteed to sum to total agreed brokerage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            {successMsg && (
              <AlertBanner variant="success">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  {successMsg}
                </span>
              </AlertBanner>
            )}

            <form onSubmit={handleCreateAgreement} className="space-y-3.5">
              <Select
                label="Target Deal"
                value={selectedDealId}
                onChange={(e) => setSelectedDealId(e.target.value)}
              >
                {deals.length === 0 ? (
                  <option value="">No deals available</option>
                ) : (
                  deals.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.deal_code} — {d.title}
                    </option>
                  ))
                )}
              </Select>

              <Select
                label="Split Rule"
                value={mode}
                onChange={(e) => setMode(e.target.value as BrokerageSplitMode)}
              >
                <option value="two_party">Case A: Two Participants (50% / 50%)</option>
                <option value="three_party">Case B: Three Participants (33.33% / 33.33% / 33.34%)</option>
                <option value="direct_mandate">Case C: Direct Mandate (Platform 100%)</option>
                <option value="custom_percentage">Custom Percentage Split</option>
                <option value="fixed_fee">Fixed Fee Split</option>
              </Select>

              <Input
                label="Total Agreed Brokerage (INR)"
                type="number"
                min={1}
                required
                value={totalBrokerage}
                onChange={(e) => setTotalBrokerage(e.target.value)}
              />

              {mode === "custom_percentage" && (
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Platform %"
                    type="number"
                    step="0.01"
                    value={customPlatformPct}
                    onChange={(e) => setCustomPlatformPct(e.target.value)}
                  />
                  <Input
                    label="Partner %"
                    type="number"
                    step="0.01"
                    value={customPartnerPct}
                    onChange={(e) => setCustomPartnerPct(e.target.value)}
                  />
                </div>
              )}

              {/* Live Preview */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Live Allocation Preview
                </p>
                {preview.error ? (
                  <p className="text-xs text-red-600">{preview.error}</p>
                ) : (
                  preview.rows.map((r) => (
                    <div
                      key={r.label}
                      className="flex items-center justify-between text-xs text-slate-800"
                    >
                      <span>
                        {r.label} ({r.sharePercentage}%)
                      </span>
                      <span className="font-mono font-semibold">
                        {formatPrice(r.allocatedAmount)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={busy}
                disabled={!selectedDealId || Boolean(preview.error)}
              >
                Create Brokerage Agreement
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Deals & Agreements List */}
      <div className="space-y-4 lg:col-span-7">
        <h2 className="text-lg font-semibold text-slate-900">
          Partnership Deals &amp; Agreements
        </h2>
        {deals.length === 0 ? (
          <EmptyState
            title="No partnership deals yet"
            description="Deals submitted by brokers or partners will appear here."
          />
        ) : (
          deals.map((d) => (
            <Card key={d.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-600">
                      {d.deal_code}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">{d.title}</h3>
                    <p className="text-xs text-slate-500">{d.city}</p>
                  </div>
                  <select
                    value={d.status}
                    onChange={(e) => handleStatusChange(d.id, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                  >
                    {[
                      "submitted",
                      "under_review",
                      "matching",
                      "negotiation",
                      "agreement_pending",
                      "agreement_signed",
                      "site_visit",
                      "booking",
                      "transaction_completed",
                      "brokerage_pending",
                      "brokerage_received",
                      "settlement_completed",
                      "cancelled",
                    ].map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>

                {d.agreements.map((agr) => (
                  <div
                    key={agr.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-800">
                        {agr.agreement_code} ({agr.agreement_type.replace("_", " ")})
                      </span>
                      <Badge variant="bronze">
                        Total: {formatPrice(Number(agr.total_agreed_brokerage))}
                      </Badge>
                    </div>
                    {agr.allocations.map((al) => (
                      <div key={al.id} className="flex justify-between text-slate-700">
                        <span>
                          {al.participant_label} ({al.share_percentage}%)
                        </span>
                        <span className="font-mono">
                          {formatPrice(Number(al.allocated_amount))} • {al.settlement_status}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
