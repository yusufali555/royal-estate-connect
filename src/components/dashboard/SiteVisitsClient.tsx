"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/FormFields";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface SiteVisitRow {
  id: string;
  scheduled_for: string | null;
  status: string;
  notes: string | null;
  property_title: string | null;
  public_listing_id: string | null;
}

export function SiteVisitsClient({ visits }: { visits: SiteVisitRow[] }) {
  const router = useRouter();
  const [publicListingCode, setPublicListingCode] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      const res = await fetch("/api/site-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicListingCode,
          scheduledFor,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to request site visit.");
      setSaved(true);
      setPublicListingCode("");
      setScheduledFor("");
      setNotes("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error scheduling site visit.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle>Request / Log a Site Visit</CardTitle>
            <CardDescription>
              Pick your preferred date &amp; time. Our team coordinates the visit privately.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            {saved && (
              <AlertBanner variant="success">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Site visit request logged!
                </span>
              </AlertBanner>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <Input
                label="Property Listing ID (Optional)"
                placeholder="e.g., PC-PUB-1001"
                value={publicListingCode}
                onChange={(e) => setPublicListingCode(e.target.value)}
              />
              <Input
                label="Preferred Date & Time"
                type="datetime-local"
                required
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
              />
              <Textarea
                label="Notes (Optional)"
                rows={2}
                placeholder="Preferred locality landmark or timing notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button type="submit" className="w-full" isLoading={loading}>
                Schedule Site Visit
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <h2 className="text-lg font-semibold text-slate-900">My Site Visits</h2>
        {visits.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-6 w-6" />}
            title="No site visits scheduled yet"
            description="Request a site visit date and our team will coordinate with the property side."
          />
        ) : (
          visits.map((v) => (
            <Card key={v.id}>
              <CardContent className="space-y-1.5 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {v.public_listing_id && (
                      <Badge variant="navy">{v.public_listing_id}</Badge>
                    )}
                    <Badge variant={v.status === "scheduled" ? "success" : "warning"}>
                      {v.status}
                    </Badge>
                  </div>
                  <span className="text-xs font-medium text-slate-700">
                    {v.scheduled_for
                      ? new Date(v.scheduled_for).toLocaleString()
                      : "Pending time"}
                  </span>
                </div>
                {v.property_title && (
                  <p className="text-sm font-semibold text-slate-900">
                    {v.property_title}
                  </p>
                )}
                {v.notes && <p className="text-xs text-slate-600">{v.notes}</p>}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
