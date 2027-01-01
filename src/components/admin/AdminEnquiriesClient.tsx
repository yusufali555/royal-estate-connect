"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Inbox, Phone } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface AdminEnquiryItem {
  id: string;
  enquiry_code: string;
  property_id?: string | null;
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

export function isFromRexAi(item: AdminEnquiryItem): boolean {
  return (
    (item.message || "").includes("[REX") ||
    (item.internal_notes || "").includes("REX")
  );
}

export function isRexFiftyFiftyLead(item: AdminEnquiryItem): boolean {
  const notes = (item.internal_notes || "").toLowerCase();
  if (notes.includes("rex lead strength: strong") || notes.includes("promoted to strong")) {
    return false;
  }
  return (
    (item.message || "").includes("[REX 50/50 Lead") ||
    notes.includes("50/50")
  );
}

export function AdminEnquiriesClient({ items }: { items: AdminEnquiryItem[] }) {
  const router = useRouter();
  const [folder, setFolder] = useState<"strong" | "fifty_fifty" | "all">("strong");
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  function applyQuickCallOutcome(
    item: AdminEnquiryItem,
    nextStatus: string,
    tag: string
  ) {
    const currentNotes = (notesMap[item.id] ?? item.internal_notes ?? "").trim();
    const stamped = `[${tag}]`;
    const nextNotes = currentNotes.includes(stamped)
      ? currentNotes
      : currentNotes
        ? `${stamped} ${currentNotes}`
        : stamped;
    setStatusMap((prev) => ({ ...prev, [item.id]: nextStatus }));
    setNotesMap((prev) => ({ ...prev, [item.id]: nextNotes }));
  }
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [visitDate, setVisitDate] = useState("");
  const [visitNotes, setVisitNotes] = useState("");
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

  async function handleScheduleVisit(item: AdminEnquiryItem) {
    if (!visitDate) {
      setError("Please select a date & time for the site visit.");
      return;
    }
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/site-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: item.property_id,
          enquiryId: item.id,
          scheduledFor: visitDate,
          notes:
            visitNotes.trim() ||
            `Site visit for ${item.visitor_name} (${item.enquiry_code})`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to schedule visit.");
      setSchedulingId(null);
      setVisitDate("");
      setVisitNotes("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error scheduling site visit.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePromoteToStrong(item: AdminEnquiryItem) {
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryId: item.id,
          status: item.status === "new" ? "qualified" : item.status,
          internalNotes: "REX Lead Strength: Strong (Promoted from 50/50)",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Promote failed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to promote lead.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePostAsRequirement(item: AdminEnquiryItem) {
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryId: item.id,
          action: "post_as_requirement",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not post requirement.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post requirement.");
    } finally {
      setBusyId(null);
    }
  }

  const fiftyFiftyItems = items.filter(isRexFiftyFiftyLead);
  const strongItems = items.filter((item) => !isRexFiftyFiftyLead(item));
  const visibleItems =
    folder === "fifty_fifty"
      ? fiftyFiftyItems
      : folder === "strong"
        ? strongItems
        : items;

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
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setFolder("strong")}
          className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            folder === "strong"
              ? "bg-[#0F172A] text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Strong &amp; Active Leads ({strongItems.length})
        </button>
        <button
          type="button"
          onClick={() => setFolder("fifty_fifty")}
          className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            folder === "fifty_fifty"
              ? "bg-amber-600 text-white"
              : "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
          }`}
        >
          REX 50/50 / Not Sure ({fiftyFiftyItems.length})
        </button>
        <button
          type="button"
          onClick={() => setFolder("all")}
          className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            folder === "all"
              ? "bg-slate-800 text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All ({items.length})
        </button>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="No leads in this folder"
          description="Switch folders above to view other enquiries."
        />
      ) : (
        visibleItems.map((item) => (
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
                {isFromRexAi(item) && (
                  <Badge variant="navy">✨ By REX AI</Badge>
                )}
                {isRexFiftyFiftyLead(item) && (
                  <Badge variant="warning">REX 50/50</Badge>
                )}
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

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-slate-500">
                Quick Call Tag:
              </span>
              {[
                { label: "Interested", status: "qualified", tag: "Called: Interested" },
                { label: "Ringing / No Answer", status: "contacted", tag: "Ringing - Call Back" },
                { label: "Call Tomorrow", status: "contacted", tag: "Follow-up Tomorrow" },
                { label: "Budget Mismatch", status: "closed", tag: "Budget Mismatch" },
              ].map((preset) => (
                <button
                  key={preset.tag}
                  type="button"
                  onClick={() =>
                    applyQuickCallOutcome(item, preset.status, preset.tag)
                  }
                  className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-[#9A7B4F] hover:bg-amber-50/50"
                >
                  {preset.label}
                </button>
              ))}
              {item.visitor_phone && (
                <a
                  href={`tel:${item.visitor_phone.replace(/\s+/g, "")}`}
                  className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Phone className="h-3 w-3" />
                  Call
                </a>
              )}
            </div>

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
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Calendar className="h-3.5 w-3.5" />}
                onClick={() =>
                  setSchedulingId(schedulingId === item.id ? null : item.id)
                }
              >
                Schedule Site Visit
              </Button>
              {isRexFiftyFiftyLead(item) && (
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={busyId === item.id}
                  onClick={() => handlePromoteToStrong(item)}
                >
                  Promote to Strong Lead
                </Button>
              )}
              {!isRexFiftyFiftyLead(item) &&
                !(item.internal_notes || "").includes("Posted as Requirement") && (
                  <Button
                    size="sm"
                    variant="secondary"
                    isLoading={busyId === item.id}
                    onClick={() => handlePostAsRequirement(item)}
                  >
                    Post as Requirement
                  </Button>
                )}
            </div>

            {schedulingId === item.id && (
              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
                <input
                  type="datetime-local"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Visit notes (optional)..."
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={busyId === item.id}
                  onClick={() => handleScheduleVisit(item)}
                >
                  Confirm Visit
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        ))
      )}
    </div>
  );
}
