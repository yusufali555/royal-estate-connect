"use client";

import React, { useState } from "react";
import { Check, Share2 } from "lucide-react";

interface SharePropertyButtonProps {
  propertyId: string;
  title: string;
  locality: string;
  priceText?: string;
  compact?: boolean;
}

export function SharePropertyButton({
  propertyId,
  title,
  locality,
  priceText,
  compact = false,
}: SharePropertyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/properties/${propertyId}`;
    const shareText = [
      title,
      locality,
      priceText ? `Price: ${priceText}` : null,
      "Royal Estate Connect",
    ]
      .filter(Boolean)
      .join(" • ");

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        // User cancelled share sheet; do not fall back to error
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => void handleShare()}
        aria-label="Share property link"
        title={copied ? "Link Copied!" : "Share Property"}
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" />
        ) : (
          <Share2 className="h-4 w-4" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label="Share property link"
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-emerald-700">Link Copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
