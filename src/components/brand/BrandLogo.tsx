import React from "react";
import { brandConfig } from "@/config/brand";

export function BrandLogo({
  variant = "light",
}: {
  variant?: "light" | "dark";
  showTagline?: boolean;
}) {
  if (variant === "light") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/logo-light.png"
        alt={`${brandConfig.name} — ${brandConfig.tagline}`}
        className="h-12 w-auto object-contain mix-blend-multiply sm:h-14"
      />
    );
  }

  return (
    <div className="inline-flex items-center gap-3.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/app-icon.png"
        alt={brandConfig.shortName}
        className="h-12 w-12 rounded-xl object-cover"
      />
      <div className="leading-tight">
        <span className="block font-serif text-xl font-bold tracking-tight text-white">
          {brandConfig.name}
        </span>
        <span className="block text-xs font-medium text-[#D6B88C]">
          {brandConfig.tagline}
        </span>
      </div>
    </div>
  );
}
