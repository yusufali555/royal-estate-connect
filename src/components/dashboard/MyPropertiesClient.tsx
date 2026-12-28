"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Heart,
  Inbox,
  PauseCircle,
  Pencil,
  PlayCircle,
  Trash2,
} from "lucide-react";
import { formatPrice } from "@/lib/format/currency";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface MySubmissionItem {
  id: string;
  submission_code: string;
  status: string;
  admin_notes: string | null;
  flaggedPhotoFields?: string[];
  property: {
    id: string;
    public_listing_id: string;
    title: string;
    city: string;
    locality: string;
    asking_price: number;
    intent: "sale" | "rent";
    status: string;
    savesCount: number;
    enquiriesCount: number;
    visitsCount: number;
    photos?: { id: string; public_url: string; sort_order: number }[];
  } | null;
}

export function MyPropertiesClient({ items }: { items: MySubmissionItem[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAction(
    propertyId: string,
    action:
      | "update_price"
      | "pause"
      | "resume"
      | "mark_sold"
      | "mark_rented"
      | "delete_photo",
    askingPrice?: number,
    mediaId?: string
  ) {
    setError(null);
    setBusyId(propertyId);
    try {
      const res = await fetch("/api/properties/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, action, askingPrice, mediaId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update property.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Building2 className="h-6 w-6" />}
        title="No property submissions yet"
        description="Submit your first property to publish or begin verification."
        action={
          <Link
            href="/dashboard/properties/submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Submit a Property
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {items.map((sub) => {
        const prop = sub.property;
        if (!prop) return null;
        const currentStatus = prop.status || sub.status;
        const isBusy = busyId === prop.id;
        const isEditing = editingId === prop.id;

        return (
          <Card key={sub.id}>
            <CardContent className="space-y-3 pt-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {sub.submission_code}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      ({prop.public_listing_id})
                    </span>
                    <Badge
                      variant={
                        currentStatus === "published" || currentStatus === "approved"
                          ? "success"
                          : currentStatus === "sold" || currentStatus === "rented"
                            ? "navy"
                            : currentStatus === "rejected"
                              ? "danger"
                              : "warning"
                      }
                    >
                      {currentStatus.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {prop.title}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {prop.locality}, {prop.city} •{" "}
                    <strong className="text-slate-900">
                      {formatPrice(Number(prop.asking_price))}
                    </strong>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                      <Heart className="h-3 w-3 text-rose-600" />
                      {prop.savesCount} Save{prop.savesCount === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      <Inbox className="h-3 w-3 text-[#9A7B4F]" />
                      {prop.enquiriesCount} Enquir{prop.enquiriesCount === 1 ? "y" : "ies"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <CalendarClock className="h-3 w-3 text-emerald-700" />
                      {prop.visitsCount} Site Visit{prop.visitsCount === 1 ? "" : "s"}
                    </span>
                  </div>
                  {sub.admin_notes && (
                    <p className="mt-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs text-amber-800">
                      Note: {sub.admin_notes}
                    </p>
                  )}
                </div>

                {currentStatus === "published" && (
                  <Link
                    href={`/properties/${prop.id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    View Live Listing
                  </Link>
                )}
              </div>

              {/* Uploaded Photos (Owner can delete any photo showing numbers) */}
              {prop.photos && prop.photos.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Uploaded Photos ({prop.photos.length})
                    </p>
                    {sub.flaggedPhotoFields && sub.flaggedPhotoFields.length > 0 && (
                      <Badge variant="warning">
                        Contact/number detected in {sub.flaggedPhotoFields.join(", ")} — delete flagged photo if needed
                      </Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                    {prop.photos.map((photo, idx) => {
                      const isFlagged = sub.flaggedPhotoFields?.includes(
                        `photo_${idx + 1}`
                      );
                      return (
                        <div
                          key={photo.id}
                          className={`relative overflow-hidden rounded-lg border bg-slate-50 ${
                            isFlagged ? "border-amber-400 ring-1 ring-amber-300" : "border-slate-200"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.public_url}
                            alt={`Property photo ${idx + 1}`}
                            className="h-20 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 px-2 py-1">
                            <span className="text-[10px] font-medium text-slate-600">
                              #{idx + 1} {isFlagged ? "(Flagged)" : ""}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(prop.id, "delete_photo", undefined, photo.id)
                              }
                              title="Delete photo"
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

              {/* Action Bar: Edit Price, Pause/Resume, Mark Sold/Rented */}
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                {isEditing ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={1000}
                      placeholder="New Price (INR)"
                      value={priceDraft}
                      onChange={(e) => setPriceDraft(e.target.value)}
                      className="w-40 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <Button
                      size="sm"
                      isLoading={isBusy}
                      onClick={() =>
                        runAction(prop.id, "update_price", Number(priceDraft))
                      }
                    >
                      Save Price
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingId(prop.id);
                      setPriceDraft(String(prop.asking_price));
                    }}
                  >
                    Edit Price
                  </Button>
                )}

                {currentStatus === "published" && (
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={isBusy}
                    leftIcon={<PauseCircle className="h-3.5 w-3.5" />}
                    onClick={() => runAction(prop.id, "pause")}
                  >
                    Pause
                  </Button>
                )}

                {currentStatus === "paused" && (
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={isBusy}
                    leftIcon={<PlayCircle className="h-3.5 w-3.5" />}
                    onClick={() => runAction(prop.id, "resume")}
                  >
                    Resume Live
                  </Button>
                )}

                {prop.intent === "sale" && currentStatus !== "sold" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    isLoading={isBusy}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    onClick={() => runAction(prop.id, "mark_sold")}
                  >
                    Mark Sold
                  </Button>
                )}

                {prop.intent === "rent" && currentStatus !== "rented" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    isLoading={isBusy}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    onClick={() => runAction(prop.id, "mark_rented")}
                  >
                    Mark Rented
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
