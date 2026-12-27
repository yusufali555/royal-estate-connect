"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Handshake } from "lucide-react";
import { formatPrice } from "@/lib/format/currency";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormFields";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface DealItem {
  id: string;
  deal_code: string;
  title: string;
  deal_type: string;
  city: string;
  locality: string | null;
  estimated_deal_value: number | null;
  status: string;
  created_at: string;
}

export function DealsClient({ deals }: { deals: DealItem[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [dealType, setDealType] = useState<"inventory_share" | "requirement_share" | "collaboration">("collaboration");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [estimatedDealValue, setEstimatedDealValue] = useState("");
  const [proposedBrokerageNotes, setProposedBrokerageNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dealCode, setDealCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDealCode(null);
    setLoading(true);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          dealType,
          city,
          locality,
          estimatedDealValue: estimatedDealValue ? Number(estimatedDealValue) : null,
          proposedBrokerageNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create deal.");
      setDealCode(json.dealCode);
      setTitle("");
      setCity("");
      setLocality("");
      setEstimatedDealValue("");
      setProposedBrokerageNotes("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error submitting deal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle>Post Partnership Opportunity</CardTitle>
            <CardDescription>
              Collaborate with verified brokers &amp; channel partners. Direct client
              contacts remain protected by the platform.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            {dealCode && (
              <AlertBanner variant="success">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Deal created! ID: <strong className="font-mono">{dealCode}</strong>
                </span>
              </AlertBanner>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <Select
                label="Opportunity Type"
                value={dealType}
                onChange={(e) =>
                  setDealType(
                    e.target.value as "inventory_share" | "requirement_share" | "collaboration"
                  )
                }
              >
                <option value="collaboration">Broker Collaboration</option>
                <option value="inventory_share">Share Available Inventory</option>
                <option value="requirement_share">Share Buyer Requirement</option>
              </Select>
              <Input
                label="Deal Title"
                required
                placeholder="e.g., Commercial Floor Mandate in Baner"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="City"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                <Input
                  label="Locality"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                />
              </div>
              <Input
                label="Estimated Deal Value (INR)"
                type="number"
                min={1}
                value={estimatedDealValue}
                onChange={(e) => setEstimatedDealValue(e.target.value)}
              />
              <Textarea
                label="Proposed Brokerage / Collaboration Notes"
                rows={2}
                value={proposedBrokerageNotes}
                onChange={(e) => setProposedBrokerageNotes(e.target.value)}
              />
              <Button type="submit" className="w-full" isLoading={loading}>
                Submit Partnership Deal
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <h2 className="text-lg font-semibold text-slate-900">My Partnership Deals</h2>
        {deals.length === 0 ? (
          <EmptyState
            icon={<Handshake className="h-6 w-6" />}
            title="No partnership deals yet"
            description="Post a collaboration opportunity or await Admin assignment to a deal."
          />
        ) : (
          deals.map((d) => (
            <Card key={d.id}>
              <CardContent className="space-y-2 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-600">
                      {d.deal_code}
                    </span>
                    <Badge variant="bronze">{d.deal_type.replace("_", " ")}</Badge>
                  </div>
                  <Badge variant="navy">{d.status.replace(/_/g, " ")}</Badge>
                </div>
                <p className="text-base font-semibold text-slate-900">{d.title}</p>
                <p className="text-xs text-slate-500">
                  {d.locality ? `${d.locality}, ${d.city}` : d.city}
                  {d.estimated_deal_value
                    ? ` • Est. Value: ${formatPrice(Number(d.estimated_deal_value))}`
                    : ""}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
