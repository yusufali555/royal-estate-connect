"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Heart,
  ImagePlus,
  Inbox,
  PauseCircle,
  Pencil,
  PlayCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { watermarkAndCompressImage } from "@/lib/privacy/watermark";
import { scanPhotoForLeakage } from "@/lib/privacy/photoScan";

function createPhotoStoragePath(userId: string): string {
  const unique =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}`;
  return `${userId}/${unique}.jpg`;
}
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
    needsThirtyDayReview?: boolean;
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
  const [closingId, setClosingId] = useState<string | null>(null);
  const [closingAction, setClosingAction] = useState<"mark_sold" | "mark_rented">(
    "mark_sold"
  );
  const [soldChannel, setSoldChannel] = useState<
    "rex" | "other_platform" | "offline"
  >("rex");
  const [rexBrokerName, setRexBrokerName] = useState("");
  const [soldDate, setSoldDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAction(
    propertyId: string,
    action:
      | "update_price"
      | "pause"
      | "resume"
      | "refresh_to_top"
      | "mark_sold"
      | "mark_rented"
      | "delete_photo"
      | "resubmit",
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

  async function handleConfirmClosure(propertyId: string) {
    setError(null);
    setBusyId(propertyId);
    try {
      const res = await fetch("/api/properties/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          action: closingAction,
          soldChannel,
          rexBrokerName: soldChannel === "rex" ? rexBrokerName.trim() : "",
          soldDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      setClosingId(null);
      setRexBrokerName("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to close property.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddPhoto(
    propertyId: string,
    nextPhotoIndex: number,
    file: File | undefined
  ) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("Please choose an image file under 5MB.");
      return;
    }

    setError(null);
    setBusyId(propertyId);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in to upload photos.");

      const photoFlags = await scanPhotoForLeakage(file, nextPhotoIndex);
      const watermarkedBlob = await watermarkAndCompressImage(file);
      const path = createPhotoStoragePath(user.id);

      const { error: upErr } = await supabase.storage
        .from("property-public-media")
        .upload(path, watermarkedBlob, { contentType: "image/jpeg" });
      if (upErr) throw new Error(`Photo upload failed: ${upErr.message}`);

      const { data: pubData } = supabase.storage
        .from("property-public-media")
        .getPublicUrl(path);

      const res = await fetch("/api/properties/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          action: "add_photo",
          storagePath: path,
          publicUrl: pubData.publicUrl,
          photoFlags,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save photo.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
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

              {prop.needsThirtyDayReview && currentStatus === "published" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <div>
                    <p className="font-semibold">
                      30-Day Listing Review: Is this property still available?
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-800">
                      Refresh it so it appears on top of search again, or mark it Sold/Rented.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      isLoading={isBusy}
                      leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                      onClick={() => runAction(prop.id, "refresh_to_top")}
                    >
                      Still Available • Refresh to Top
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setClosingId(prop.id);
                        setClosingAction(
                          prop.intent === "rent" ? "mark_rented" : "mark_sold"
                        );
                      }}
                    >
                      Mark {prop.intent === "rent" ? "Rented" : "Sold"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Uploaded Photos (Lister can add replacement photos or delete flagged ones) */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Uploaded Photos ({prop.photos?.length ?? 0})
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {sub.flaggedPhotoFields && sub.flaggedPhotoFields.length > 0 && (
                      <Badge variant="warning">
                        Number detected in {sub.flaggedPhotoFields.join(", ")}
                      </Badge>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50">
                      <ImagePlus className="h-3.5 w-3.5 text-[#9A7B4F]" />
                      {isBusy ? "Uploading..." : "Add Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void handleAddPhoto(
                            prop.id,
                            prop.photos?.length ?? 0,
                            file
                          );
                        }}
                      />
                    </label>
                    {(currentStatus === "correction_required" ||
                      currentStatus === "rejected") && (
                      <Button
                        size="sm"
                        isLoading={isBusy}
                        leftIcon={<RefreshCw className="h-3 w-3" />}
                        onClick={() => runAction(prop.id, "resubmit")}
                      >
                        Resubmit for Review
                      </Button>
                    )}
                  </div>
                </div>
                {prop.photos && prop.photos.length > 0 && (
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
                )}
              </div>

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
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => runAction(prop.id, "refresh_to_top")}
                  >
                    Refresh to Top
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
                    onClick={() => {
                      setClosingId(prop.id);
                      setClosingAction("mark_sold");
                    }}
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
                    onClick={() => {
                      setClosingId(prop.id);
                      setClosingAction("mark_rented");
                    }}
                  >
                    Mark Rented
                  </Button>
                )}
              </div>

              {closingId === prop.id && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-semibold text-slate-900">
                    Confirm {closingAction === "mark_rented" ? "Rented" : "Sold"} Details
                  </p>
                  <div className="space-y-1.5">
                    <p className="font-medium text-slate-700">
                      Where was this property closed?
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {(
                        [
                          ["rex", "Through Royal Estate Connect (REX)"],
                          ["other_platform", "Through Another Platform"],
                          ["offline", "Offline / Direct Deal"],
                        ] as const
                      ).map(([val, label]) => (
                        <label
                          key={val}
                          className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-medium ${
                            soldChannel === val
                              ? "border-[#9A7B4F] bg-white text-slate-900"
                              : "border-slate-200 bg-white/70 text-slate-600"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`soldChannel-${prop.id}`}
                            checked={soldChannel === val}
                            onChange={() => setSoldChannel(val)}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {soldChannel === "rex" && (
                    <div>
                      <label className="mb-1 block font-medium text-slate-700">
                        Who was the REX Broker / Coordinator?
                      </label>
                      <input
                        type="text"
                        placeholder="Enter broker / coordinator name..."
                        value={rexBrokerName}
                        onChange={(e) => setRexBrokerName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 sm:max-w-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Date of {closingAction === "mark_rented" ? "Renting" : "Sale"}
                    </label>
                    <input
                      type="date"
                      value={soldDate}
                      onChange={(e) => setSoldDate(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      isLoading={isBusy}
                      onClick={() => handleConfirmClosure(prop.id)}
                    >
                      Confirm &amp; Close Listing
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setClosingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
