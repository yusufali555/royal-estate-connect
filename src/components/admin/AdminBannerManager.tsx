"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Megaphone,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  HomepageBannerSettings,
  HomepageBannerSlide,
} from "@/config/banners";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { AlertBanner } from "@/components/ui/States";

export function AdminBannerManager({
  initialSettings,
  canEdit,
}: {
  initialSettings: HomepageBannerSettings;
  canEdit: boolean;
}) {
  const [enabled, setEnabled] = useState(initialSettings.enabled);
  const [slides, setSlides] = useState<HomepageBannerSlide[]>(
    initialSettings.slides
  );
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function saveToServer(
    nextEnabled: boolean,
    nextSlides: HomepageBannerSlide[],
    message?: string
  ) {
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled, slides: nextSlides }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to save homepage banners.");
        return;
      }
      setSavedMsg(message || "Homepage banner settings saved.");
    } catch {
      setError("Network error while saving banner settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadImage(idx: number, file: File) {
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/banners", {
        method: "PUT",
        body: fd,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Image upload failed.");
        return;
      }
      const updated = slides.map((s, i) =>
        i === idx ? { ...s, imageUrl: data.url! } : s
      );
      setSlides(updated);
      setSavedMsg("Banner image uploaded. Click Save All Changes to publish.");
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
    }
  }

  function updateSlide(idx: number, patch: Partial<HomepageBannerSlide>) {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    );
  }

  function moveSlide(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSlides(next);
    if (editingIndex === idx) setEditingIndex(target);
  }

  function addSlide() {
    const nextSlide: HomepageBannerSlide = {
      id: `slide-${Date.now()}`,
      badge: "SPECIAL OFFER",
      title: "New Ad or Announcement Headline",
      subtitle: "Add a short description or leave blank if using a banner image.",
      ctaLabel: "View Offer",
      ctaHref: "/buy",
      imageUrl: null,
      theme: "navy_gold",
      isActive: true,
    };
    const next = [nextSlide, ...slides];
    setSlides(next);
    setEditingIndex(0);
  }

  function deleteSlide(idx: number) {
    if (!window.confirm("Remove this slide from the homepage banner?")) return;
    const next = slides.filter((_, i) => i !== idx);
    setSlides(next);
    if (editingIndex === idx) setEditingIndex(null);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4 text-[#9A7B4F]" />
              Homepage Sliding Ad &amp; Offer Banner (16:9)
            </CardTitle>
            <CardDescription>
              Recommended designer size:{" "}
              <span className="font-semibold text-slate-700">
                1200 × 675 px (or 1600 × 900 px) — 16:9 landscape
              </span>
              . Keep text away from bottom 12% &amp; top-right corner.
            </CardDescription>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const next = !enabled;
                  setEnabled(next);
                  void saveToServer(
                    next,
                    slides,
                    `Homepage banner turned ${next ? "ON" : "OFF"}.`
                  );
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  enabled
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-300 bg-slate-100 text-slate-600"
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    enabled ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                Banner: {enabled ? "ON" : "OFF"}
              </button>

              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={addSlide}
              >
                Add Slide
              </Button>
              <Button
                size="sm"
                isLoading={saving}
                onClick={() => void saveToServer(enabled, slides)}
              >
                Save All Changes
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {error && <AlertBanner variant="error">{error}</AlertBanner>}
        {savedMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <div className="space-y-2.5">
          {slides.map((slide, idx) => {
            const isEditing = editingIndex === idx;
            return (
              <div
                key={slide.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    {slide.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={slide.imageUrl}
                        alt={slide.title || "Banner preview"}
                        className="h-9 w-16 shrink-0 rounded object-cover border border-slate-200"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {slide.title || "Image-only Ad Slide"}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {slide.badge || "No badge"} • Link: {slide.ctaHref || "None"}
                      </p>
                    </div>
                  </div>

                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="cursor-pointer rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, 1)}
                        disabled={idx === slides.length - 1}
                        title="Move down"
                        className="cursor-pointer rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSlide(idx, { isActive: !slide.isActive })
                        }
                        title={slide.isActive ? "Hide slide" : "Show slide"}
                        className="cursor-pointer rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                      >
                        {slide.isActive ? (
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingIndex(isEditing ? null : idx)
                        }
                        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        {isEditing ? "Done" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSlide(idx)}
                        title="Delete slide"
                        className="cursor-pointer rounded border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing && canEdit && (
                  <div className="mt-3 grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        value={slide.badge}
                        onChange={(e) =>
                          updateSlide(idx, { badge: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Background Theme (if no photo)
                      </label>
                      <select
                        value={slide.theme}
                        onChange={(e) =>
                          updateSlide(idx, {
                            theme: e.target.value as HomepageBannerSlide["theme"],
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="navy_gold">Royal Navy &amp; Gold</option>
                        <option value="emerald_gold">Emerald &amp; Gold</option>
                        <option value="slate_bronze">Charcoal &amp; Bronze</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Headline (optional if text is already in uploaded image)
                      </label>
                      <input
                        type="text"
                        value={slide.title}
                        onChange={(e) =>
                          updateSlide(idx, { title: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={slide.subtitle}
                        onChange={(e) =>
                          updateSlide(idx, { subtitle: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Button Text (e.g. View Offer)
                      </label>
                      <input
                        type="text"
                        value={slide.ctaLabel}
                        onChange={(e) =>
                          updateSlide(idx, { ctaLabel: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Link URL (where button opens)
                      </label>
                      <input
                        type="text"
                        value={slide.ctaHref}
                        onChange={(e) =>
                          updateSlide(idx, { ctaHref: e.target.value })
                        }
                        placeholder="/buy, /projects, /contact, or /properties/..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadImage(idx, f);
                          e.target.value = "";
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        isLoading={uploading}
                        leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Upload 16:9 Photo (1200×675)
                      </Button>
                      {slide.imageUrl && (
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          onClick={() => updateSlide(idx, { imageUrl: null })}
                        >
                          Remove Photo
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
