"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Lock,
  Megaphone,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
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
  submitter: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
  } | null;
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
    is_verified?: boolean;
  } | null;
  private_details: {
    lister_type?: string;
    commission_eligible?: boolean;
    owner_legal_name: string | null;
    owner_mobile: string | null;
    owner_email: string | null;
    full_address: string | null;
    google_maps_link?: string | null;
    relationship_to_property: string;
  } | null;
  documents: {
    id: string;
    file_name: string;
    storage_path: string;
  }[];
  media: {
    id: string;
    public_url: string;
    storage_path: string;
    sort_order: number;
  }[];
}

export function ApprovalsClient({ items }: { items: AdminSubmissionItem[] }) {
  const router = useRouter();
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [promotedMsg, setPromotedMsg] = useState<string | null>(null);

  async function handlePromoteToBanner(item: AdminSubmissionItem) {
    if (!item.property) return;
    setError(null);
    setPromotedMsg(null);
    setBusyId(item.id);
    try {
      const getRes = await fetch("/api/admin/banners", { cache: "no-store" });
      const current = (await getRes.json()) as {
        slides?: { id: string }[];
      };
      const existingSlides = Array.isArray(current.slides) ? current.slides : [];
      const slideId = `prop-${item.property.id}`;
      const newSlide = {
        id: slideId,
        badge: `HOT PROPERTY • ${
          item.property.intent === "rent" ? "FOR RENT" : "FOR SALE"
        }`,
        title: item.property.title,
        subtitle: `${item.property.locality}, ${item.property.city} • ${formatPrice(
          Number(item.property.asking_price)
        )}`,
        ctaLabel: "View Property",
        ctaHref: `/properties/${item.property.id}`,
        imageUrl: item.media?.[0]?.public_url ?? null,
        theme: "navy_gold",
        isActive: true,
      };
      const updatedSlides = [
        newSlide,
        ...existingSlides.filter((s) => s.id !== slideId),
      ];
      const postRes = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: true, slides: updatedSlides }),
      });
      const postJson = (await postRes.json()) as { error?: string };
      if (!postRes.ok) {
        throw new Error(postJson.error || "Unable to promote to banner.");
      }
      setPromotedMsg(
        `"${item.property.title}" promoted to Homepage Sliding Banner (Manage in Settings & Ads).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to promote to banner."
      );
    } finally {
      setBusyId(null);
    }
  }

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

  async function handleToggleVerified(
    item: AdminSubmissionItem,
    grant: boolean
  ) {
    if (!item.property) return;
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: grant ? "grant_verified" : "revoke_verified",
          propertyId: item.property.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Verification update failed.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update verified badge."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeletePhoto(item: AdminSubmissionItem, mediaId: string) {
    if (!item.property) return;
    setError(null);
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_photo",
          propertyId: item.property.id,
          mediaId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not delete photo.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete photo.");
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
      {promotedMsg && (
        <AlertBanner variant="success">{promotedMsg}</AlertBanner>
      )}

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
                      {item.leakage_flags.some((f) => f.field?.startsWith("photo_"))
                        ? "Photo Flagged"
                        : "Text Contact Leakage"}{" "}
                      ({item.leakage_flags.length})
                    </Badge>
                  )}
                  {item.admin_notes?.includes("Resubmitted by lister") && (
                    <Badge variant="bronze">Resubmitted After Correction</Badge>
                  )}
                  {item.admin_notes?.includes("REX AI") && (
                    <Badge variant="navy">✨ By REX AI</Badge>
                  )}
                  {item.property?.is_verified && (
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Badge Active
                    </Badge>
                  )}
                  {(item.status === "submitted" || item.status === "under_review") &&
                    (!item.leakage_flags || item.leakage_flags.length === 0) &&
                    !item.admin_notes?.includes("Resubmitted by lister") && (
                      <Badge variant="navy">Verification Review</Badge>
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <Lock className="h-3.5 w-3.5 text-[#9A7B4F]" />
                    Private Submitter &amp; Ownership Details (Staff Only)
                  </p>
                  <Badge
                    variant={
                      item.private_details.commission_eligible ? "bronze" : "neutral"
                    }
                  >
                    {item.private_details.lister_type === "broker_referrer"
                      ? "Broker / Referrer (Commission Eligible)"
                      : "Property Owner (No Commission)"}
                  </Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {item.submitter && (
                    <p>
                      <strong>Submitted By:</strong> {item.submitter.full_name} (
                      {item.submitter.phone || item.submitter.email})
                    </p>
                  )}
                  <p>
                    <strong>Owner Name:</strong>{" "}
                    {item.private_details.owner_legal_name || "Not provided (contact submitter)"}
                  </p>
                  <p>
                    <strong>Owner Mobile:</strong>{" "}
                    {item.private_details.owner_mobile || "Not provided"}
                  </p>
                  <p>
                    <strong>Full Address:</strong>{" "}
                    {item.private_details.full_address || "Not provided"}
                  </p>
                </div>
              </div>
            )}

            {item.media && item.media.length > 0 && item.property && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Uploaded Photos ({item.media.length}) — Admin can delete flagged photos before approving
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {item.media.map((photo, idx) => {
                    const isFlagged = (item.leakage_flags ?? []).some(
                      (f) => f.field === `photo_${idx + 1}`
                    );
                    return (
                      <div
                        key={photo.id}
                        className={`overflow-hidden rounded-lg border bg-slate-50 ${
                          isFlagged
                            ? "border-red-400 ring-1 ring-red-300"
                            : "border-slate-200"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.public_url}
                          alt={`Listing photo ${idx + 1}`}
                          className="h-24 w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-1 px-2 py-1">
                          <span
                            className={`text-[10px] font-semibold ${
                              isFlagged ? "text-red-700" : "text-slate-600"
                            }`}
                          >
                            #{idx + 1} {isFlagged ? "(Flagged)" : ""}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDeletePhoto(item, photo.id)}
                            className="inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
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
                {item.property && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      isLoading={busyId === item.id}
                      leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                      onClick={() =>
                        handleToggleVerified(item, !item.property?.is_verified)
                      }
                    >
                      {item.property.is_verified
                        ? "Remove Verified Badge"
                        : "Grant Verified Badge"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busyId === item.id}
                      leftIcon={<Megaphone className="h-3.5 w-3.5 text-[#9A7B4F]" />}
                      onClick={() => handlePromoteToBanner(item)}
                    >
                      Promote to Banner
                    </Button>
                  </>
                )}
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
