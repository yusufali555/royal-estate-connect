"use client";

import React, { useEffect, useState } from "react";
import { brandConfig } from "@/config/brand";

export function AppSplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);

    if (!isStandalone) return;
    if (window.sessionStorage.getItem("rex_splash_seen") === "1") return;

    window.sessionStorage.setItem("rex_splash_seen", "1");

    const showTimer = setTimeout(() => setVisible(true), 0);
    const fadeTimer = setTimeout(() => setFading(true), 900);
    const hideTimer = setTimeout(() => setVisible(false), 1250);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#0F172A] px-6 text-center transition-opacity duration-300 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/app-icon.png"
        alt={brandConfig.shortName}
        className="h-20 w-20 rounded-2xl border border-[#E5C99B]/40 object-cover shadow-2xl"
      />
      <h1 className="mt-5 font-serif text-2xl font-bold tracking-tight text-white">
        {brandConfig.name}
      </h1>
      <p className="mt-1.5 text-xs font-medium tracking-wide text-[#E5C99B]">
        {brandConfig.tagline}
      </p>
    </div>
  );
}
