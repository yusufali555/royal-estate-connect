"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Heart, MapPin, ShieldCheck, X } from "lucide-react";
import { CATEGORY_LABELS, formatPrice, FURNISHING_LABELS } from "@/lib/format/currency";
import type { PublicProperty } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/States";
import { LikePropertyButton } from "@/components/marketplace/LikePropertyButton";

export interface LikedPropertyItem {
  property: PublicProperty;
  coverUrl: string | null;
}

export function LikedPropertiesClient({
  items,
}: {
  items: LikedPropertyItem[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  function toggleCompare(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  const selectedItems = items.filter((it) =>
    selectedIds.includes(it.property.id)
  );

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" />}
        title="No liked properties yet"
        description="Tap the Like button on any property listing to save it here for quick access."
        action={
          <Link
            href="/buy"
            className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Explore Properties &rarr;
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Compare Bar */}
      {items.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-xs text-slate-600">
            Select <strong>2 or 3 properties</strong> using the Compare checkbox to compare price, area, and specs side-by-side.
          </p>
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Clear ({selectedIds.length})
              </button>
            )}
            <Button
              size="sm"
              disabled={selectedItems.length < 2}
              leftIcon={<ArrowLeftRight className="h-3.5 w-3.5" />}
              onClick={() => setCompareOpen(true)}
            >
              Compare ({selectedItems.length}/3)
            </Button>
          </div>
        </div>
      )}

      {/* Liked Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ property: item, coverUrl }) => {
          const isChecked = selectedIds.includes(item.id);
          return (
            <Card
              key={item.id}
              className={`flex h-full flex-col overflow-hidden transition hover:shadow-md ${
                isChecked
                  ? "border-[#9A7B4F] ring-2 ring-[#9A7B4F]/25"
                  : "hover:border-[#9A7B4F]/50"
              }`}
            >
              <div className="relative h-44 w-full bg-slate-900">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-xs text-slate-400">
                    {item.public_listing_id}
                  </div>
                )}
                <div className="absolute right-2.5 top-2.5">
                  <LikePropertyButton
                    propertyId={item.id}
                    initialLiked={true}
                    size="sm"
                  />
                </div>
                {items.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    className={`absolute left-2.5 top-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm transition ${
                      isChecked
                        ? "bg-[#9A7B4F] text-white"
                        : "bg-white/90 text-slate-800 hover:bg-white"
                    }`}
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    {isChecked ? "Selected" : "Compare"}
                  </button>
                )}
              </div>
              <CardContent className="flex flex-1 flex-col justify-between space-y-3 pt-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="navy">{item.public_listing_id}</Badge>
                    <Badge variant="bronze">
                      {item.intent === "sale" ? "For Sale" : "For Rent"}
                    </Badge>
                    {item.is_verified && (
                      <Badge variant="success">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 line-clamp-1">
                    {item.title}
                  </h2>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-[#9A7B4F]" />
                    {item.locality}, {item.city}
                  </p>
                  <p className="text-xs text-slate-600">
                    {CATEGORY_LABELS[item.category]}
                    {item.furnishing ? ` • ${FURNISHING_LABELS[item.furnishing]}` : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <p className="text-base font-bold text-slate-900">
                    {formatPrice(Number(item.asking_price))}
                    {item.intent === "rent" ? " / mo" : ""}
                  </p>
                  <Link
                    href={`/properties/${item.id}`}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    View &rarr;
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && selectedItems.length >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]">
          <div className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Side-by-Side Property Comparison ({selectedItems.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Compare your shortlisted properties at a glance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                aria-label="Close comparison"
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="w-32 py-2.5 pr-3 font-semibold text-slate-500">
                      Feature
                    </th>
                    {selectedItems.map(({ property: p }) => (
                      <th key={p.id} className="px-3 py-2.5 font-bold text-slate-900">
                        <div>{p.title}</div>
                        <span className="font-mono text-[10px] font-medium text-[#9A7B4F]">
                          {p.public_listing_id}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Price</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 font-bold text-slate-900">
                        {formatPrice(Number(p.asking_price))}
                        {p.intent === "rent" ? " / month" : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Location</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 text-slate-700">
                        {p.locality}, {p.city}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Category</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 text-slate-700">
                        {p.intent === "sale" ? "For Sale" : "For Rent"} •{" "}
                        {CATEGORY_LABELS[p.category]}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Bed / Bath</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 text-slate-700">
                        {p.bedrooms !== null ? `${p.bedrooms} BHK` : "—"}
                        {p.bathrooms !== null ? ` • ${p.bathrooms} Bath` : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Carpet Area</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 text-slate-700">
                        {p.carpet_area_sqft ? `${p.carpet_area_sqft} sq.ft.` : "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Furnishing</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 text-slate-700">
                        {p.furnishing ? FURNISHING_LABELS[p.furnishing] : "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Availability</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-2.5 text-slate-700">
                        {p.availability || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-semibold text-slate-500">Action</td>
                    {selectedItems.map(({ property: p }) => (
                      <td key={p.id} className="px-3 py-3">
                        <Link
                          href={`/properties/${p.id}`}
                          className="inline-block rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                        >
                          Open Listing &rarr;
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
