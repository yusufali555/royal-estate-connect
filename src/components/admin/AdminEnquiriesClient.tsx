"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Inbox } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface AdminEnquiryItem {
  id: string;
  enquiry_code: string;
  visitor_name: string;
  visitor_phone: string;
  visitor_email: string | null;
  budget: string | null;
  message: string | null;
  preferred_contact_time: string | null;
  status: string;
  internal_notes: string | null;
  created_at: string;
  property_title: string | null;
  public_listing_id: string | null;
}

export function AdminEnquiriesClient({ items }: { items: AdminEnquiryItem[] }) {
  const router = useRouter();
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(item: AdminEnquiryItem) {
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryId: item.id,
          status: statusMap[item.id] ?? item.status,
          internalNotes: notesMap[item.id] ?? item.internal_notes ?? "",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update enquiry.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="h-6 w-6" />}
        title="Enquiry inbox is empty"
        description="Public property enquiries will appear here with reference IDs."
      />
    );
  }

  return (
    <div className="space-y-4">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {items.map((item) => (
        <Card key={item.id}>
          <CardContent className="space-y-3 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-700">
                  {item.enquiry_code}
                </span>
                {item.public_listing_id && (
                  <Badge variant="navy">{item.public_listing_id}</Badge>
                )}
                <Badge variant={item.status === "new" ? "warning" : "success"}>
                  {item.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <span className="text-xs text-slate-400">
                {new Date(item.created_at).toLocaleDateString()}
              </span>
            </div>

            <div className="grid gap-2 text-xs text-slate-700 sm:grid-cols-2">
              <p>
                <strong>Visitor:</strong> {item.visitor_name} ({item.visitor_phone})
              </p>
              <p>
                <strong>Email:</strong> {item.visitor_email || "—"}
              </p>
              <p>
                <strong>Property:</strong> {item.property_title || "—"}
              </p>
              <p>
                <strong>Budget / Time:</strong> {item.budget || "—"} •{" "}
                {item.preferred_contact_time || "Anytime"}
              </p>
            </div>

            {item.message && (
              <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                {item.message}
              </p>
            )}

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
              <select
                value={statusMap[item.id] ?? item.status}
                onChange={(e) =>
                  setStatusMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                {[
                  "new",
                  "assigned",
                  "contacted",
                  "site_visit_scheduled",
                  "qualified",
                  "closed",
                  "spam",
                ].map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Internal staff notes..."
                value={notesMap[item.id] ?? item.internal_notes ?? ""}
                onChange={(e) =>
                  setNotesMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <Button
                size="sm"
                isLoading={busyId === item.id}
                onClick={() => handleSave(item)}
              >
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
