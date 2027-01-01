"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { HomepageBannerSlide } from "@/config/banners";

const THEME_CLASSES: Record<HomepageBannerSlide["theme"], string> = {
  navy_gold:
    "bg-gradient-to-br from-[#0B1120] via-[#13203B] to-[#1E293B] text-white",
  emerald_gold:
    "bg-gradient-to-br from-[#071E1A] via-[#0F332B] to-[#164237] text-white",
  slate_bronze:
    "bg-gradient-to-br from-[#18181B] via-[#27221E] to-[#3B2E1E] text-white",
};

export function HomepageBannerSlider({
  slides,
}: {
  slides: HomepageBannerSlide[];
}) {
  const activeSlides = slides.filter((s) => s.isActive);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const total = activeSlides.length;
  const safeIndex = total > 0 ? index % total : 0;

  useEffect(() => {
    if (total <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 5000);
    return () => clearInterval(timer);
  }, [total, paused]);

  if (total === 0) return null;

  const current = activeSlides[safeIndex];

  function prevSlide() {
    setIndex((prev) => (prev - 1 + total) % total);
  }

  function nextSlide() {
    setIndex((prev) => (prev + 1) % total);
  }

  const slideVisual = (
    <>
      {current.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current.imageUrl}
          alt={current.title || "Advertisement Banner"}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="relative flex h-full w-full flex-col justify-center p-5 pb-8 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#9A7B4F]/20 blur-3xl"
          />
          <div className="relative z-10 max-w-xl space-y-1.5 sm:space-y-3">
            {current.badge && (
              <span className="inline-block rounded-full border border-[#E5C99B]/40 bg-[#9A7B4F]/25 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#F4DFB8] sm:text-[11px]">
                {current.badge}
              </span>
            )}
            {current.title && (
              <h2 className="text-base font-bold leading-snug text-white line-clamp-2 sm:text-3xl sm:leading-tight">
                {current.title}
              </h2>
            )}
            {current.subtitle && (
              <p className="text-xs leading-relaxed text-slate-200 line-clamp-2 sm:text-sm">
                {current.subtitle}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );

  return (
    <section
      aria-label="Spotlight Offers and Announcements"
      className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8"
    >
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => {
          setPaused(true);
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartX.current;
          const endX = e.changedTouches[0]?.clientX ?? null;
          touchStartX.current = null;
          setPaused(false);
          if (startX !== null && endX !== null) {
            const diff = startX - endX;
            if (Math.abs(diff) > 40) {
              if (diff > 0) nextSlide();
              else prevSlide();
            }
          }
        }}
        className={`relative aspect-video w-full overflow-hidden rounded-2xl border border-[#9A7B4F]/30 shadow-lg sm:max-h-[420px] ${
          current.imageUrl ? "bg-slate-950" : THEME_CLASSES[current.theme]
        }`}
      >
        {current.ctaHref ? (
          <Link
            href={current.ctaHref}
            aria-label={current.title || "Open offer"}
            className="block h-full w-full"
          >
            {slideVisual}
          </Link>
        ) : (
          <div className="h-full w-full">{slideVisual}</div>
        )}

        {/* Unobtrusive bottom dots to move between slides */}
        {total > 1 && (
          <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-950/35 px-2.5 py-1">
            {activeSlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIndex(idx);
                }}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  idx === safeIndex
                    ? "w-5 bg-[#E5C99B]"
                    : "w-1.5 bg-white/55 hover:bg-white/85"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
