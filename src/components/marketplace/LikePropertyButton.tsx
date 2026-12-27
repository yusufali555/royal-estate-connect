"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";

export function LikePropertyButton({
  propertyId,
  requirementCode,
  initialLiked = false,
  size = "sm",
}: {
  propertyId: string;
  requirementCode?: string;
  initialLiked?: boolean;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [busy, setBusy] = useState(false);

  async function toggleLike() {
    setBusy(true);
    try {
      const res = await fetch("/api/saved-properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, requirementCode }),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const json = await res.json();
      if (res.ok && typeof json.liked === "boolean") {
        setLiked(json.liked);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const sizeClass =
    size === "md" ? "px-3.5 py-2 text-xs" : "px-2.5 py-1 text-[11px]";

  return (
    <button
      type="button"
      disabled={busy}
      onClick={toggleLike}
      className={`inline-flex items-center gap-1.5 rounded-lg border font-semibold transition cursor-pointer disabled:opacity-50 ${sizeClass} ${
        liked
          ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      <Heart className={`h-3.5 w-3.5 ${liked ? "fill-rose-600 text-rose-600" : ""}`} />
      <span>{liked ? "Liked" : "Like"}</span>
    </button>
  );
}
