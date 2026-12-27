"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, FileText, Lock, XCircle } from "lucide-react";
import { formatPrice } from "@/lib/format/currency";
import type { LeakageFlag } from "@/lib/privacy/leakageCheck";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface AdminSubmissionItem {
  id: string;
  submission_code: string;
  status: string;
  leakage_flags: LeakageFlag[];
  admin_notes: string | null;
  created_at: string;
  property: {
    id: string;
    public_listing_id: string;
    title: string;
    description: string;
    city: string;
    locality: string;
    asking_price: number;
    intent: string;
    category: string;
  } | null;
  private_details: {
    owner_legal_name: string;
    owner_mobile: string;
    owner_email: string | null;
    full_address: string;
    relationship_to_property: string;
  } | null;
  documents: {
    id: string;
    file_name: string;
    storage_path: string;
  }[];
}

export function ApprovalsClient({ items }: { items: AdminSubmissionItem[] }) {
  const router = useRouter();
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAction(
    item: AdminSubmissionItem,
    action: "approve" | "correction_required" | "reject"
  ) {
    if (!item.property) return;
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          propertyId: item.property.id,
          submissionId: item.id,
          adminNotes: notesMap[item.id] || "",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update submission.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleOpenDoc(propertyId: string, storagePath: string) {
    setError(null);
    const res = await fetch("/api/admin/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "signed_doc_url",
        propertyId,
        storagePath,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.signedUrl) {
      setError(json.error || "Could not open private document.");
      return;
    }
    window.open(json.signedUrl, "_blank", "noopener,noreferrer");
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-6 w-6" />}
        title="No submissions in queue"
        description="Submitted properties awaiting verification will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {items.map((item) => (
        <Card key={item.id}>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-600">
                    {item.submission_code}
                  </span>
                  {item.property && (
                    <span className="font-mono text-xs text-slate-400">
                      ({item.property.public_listing_id})
                    </span>
                  )}
                  <Badge
                    variant={
                      item.status === "published"
                        ? "success"
                        : item.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {item.status.replace("_", " ")}
                  </Badge>
                  {item.leakage_flags && item.leakage_flags.length > 0 && (
                    <Badge variant="danger">
                      <AlertTriangle className="h-3 w-3" />
                      {item.leakage_flags.length} Contact Leakage Flag(s)
                    </Badge>
                  )}
                </div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {item.property?.title || "Untitled"}
                </h2>
                <p className="text-xs text-slate-500">
                  {item.property?.locality}, {item.property?.city} •{" "}
                  {item.property?.asking_price
                    ? formatPrice(Number(item.property.asking_price))
                    : ""}
                </p>
              </div>
            </div>

            {item.leakage_flags && item.leakage_flags.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <p className="font-semibold">Automated Privacy Flags:</p>
                <ul className="mt-1 list-disc pl-4">
                  {item.leakage_flags.map((f, idx) => (
                    <li key={idx}>
                      {f.type} in <strong>{f.field}</strong>: &ldquo;{f.match}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.private_details && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-900">
                  <Lock className="h-3.5 w-3.5 text-[#9A7B4F]" />
                  Private Ownership &amp; Address (Staff Only)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <p>Owner: {item.private_details.owner_legal_name}</p>
                  <p>Mobile: {item.private_details.owner_mobile}</p>
                  <p>Relationship: {item.private_details.relationship_to_property}</p>
                  <p>Full Address: {item.private_details.full_address}</p>
                </div>
              </div>
            )}

            {item.documents.length > 0 && item.property && (
              <div className="flex flex-wrap gap-2">
                {item.documents.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => handleOpenDoc(item.property!.id, doc.storage_path)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#9A7B4F]" />
                    {doc.file_name} (Signed URL)
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <input
                type="text"
                placeholder="Admin review notes or correction reason..."
                value={notesMap[item.id] ?? item.admin_notes ?? ""}
                onChange={(e) =>
                  setNotesMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  isLoading={busyId === item.id}
                  onClick={() => handleAction(item, "approve")}
                >
                  Approve &amp; Publish
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  isLoading={busyId === item.id}
                  onClick={() => handleAction(item, "correction_required")}
                >
                  Request Correction
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  isLoading={busyId === item.id}
                  leftIcon={<XCircle className="h-3.5 w-3.5" />}
                  onClick={() => handleAction(item, "reject")}
                >
                  Reject
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
