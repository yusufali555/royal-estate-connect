"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Grid2X2, X } from "lucide-react";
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
  const [allOpen, setAllOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const total = activeSlides.length;
  const safeIndex = total > 0 ? index % total : 0;

  useEffect(() => {
    if (total <= 1 || paused || allOpen) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 5000);
    return () => clearInterval(timer);
  }, [total, paused, allOpen]);

  if (total === 0) return null;

  const current = activeSlides[safeIndex];

  function prevSlide() {
    setIndex((prev) => (prev - 1 + total) % total);
  }

  function nextSlide() {
    setIndex((prev) => (prev + 1) % total);
  }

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
        {/* Background Photo if uploaded */}
        {current.imageUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.imageUrl}
              alt={current.title || "Advertisement Banner"}
              className="absolute inset-0 h-full w-full object-cover"
            />
            {(current.title || current.subtitle || current.ctaLabel) && (
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-slate-950/15" />
            )}
          </>
        )}

        {/* Decorative subtle glow for non-image slides */}
        {!current.imageUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#9A7B4F]/20 blur-3xl"
          />
        )}

        {/* Integrated Top-Right "All (N)" Pill */}
        {total > 1 && (
          <button
            type="button"
            onClick={() => setAllOpen(true)}
            className="absolute right-3 top-3 z-20 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-slate-950/60 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs transition hover:bg-slate-950/85 sm:text-xs"
          >
            <Grid2X2 className="h-3 w-3 text-[#E5C99B]" />
            <span>All ({total})</span>
          </button>
        )}

        {/* Integrated Slide Content */}
        <div className="relative z-10 flex h-full flex-col justify-end p-4 pb-8 sm:justify-center sm:p-10 sm:pb-10">
          <div className="max-w-xl space-y-1.5 sm:space-y-3">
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
              <p className="hidden text-xs leading-relaxed text-slate-200 line-clamp-2 sm:block sm:text-sm">
                {current.subtitle}
              </p>
            )}
            {current.ctaLabel && current.ctaHref && (
              <div className="pt-1">
                <Link
                  href={current.ctaHref}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#9A7B4F] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#82663F] sm:px-5 sm:py-2 sm:text-xs"
                >
                  <span>{current.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Integrated Left / Right Arrows */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-950/45 text-white transition hover:bg-slate-950/75 sm:left-3 sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-950/45 text-white transition hover:bg-slate-950/75 sm:right-3 sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}

        {/* Integrated Bottom Dots */}
        {total > 1 && (
          <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
            {activeSlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                  idx === safeIndex
                    ? "w-5 bg-[#E5C99B]"
                    : "w-1.5 bg-white/45 hover:bg-white/75"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* View All Slides Modal */}
      {allOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  All Offers &amp; Highlights ({total})
                </h3>
                <p className="text-xs text-slate-500">
                  Tap any slide to jump to it or open its offer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAllOpen(false)}
                aria-label="Close all slides"
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {activeSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  onClick={() => {
                    setIndex(idx);
                    setAllOpen(false);
                  }}
                  className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 transition hover:border-[#9A7B4F] hover:shadow-md"
                >
                  <div
                    className={`relative aspect-video w-full p-4 flex flex-col justify-end ${
                      slide.imageUrl ? "bg-slate-950" : THEME_CLASSES[slide.theme]
                    }`}
                  >
                    {slide.imageUrl && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                      </>
                    )}
                    <div className="relative z-10 space-y-1">
                      {slide.badge && (
                        <span className="inline-block rounded-full bg-[#9A7B4F]/40 px-2 py-0.5 text-[9px] font-bold text-[#F4DFB8]">
                          {slide.badge}
                        </span>
                      )}
                      <p className="text-sm font-bold text-white line-clamp-2">
                        {slide.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-slate-50 px-3 py-2 text-xs">
                    <span className="text-slate-600 line-clamp-1">
                      {slide.subtitle || "Tap to view"}
                    </span>
                    {slide.ctaLabel && slide.ctaHref && (
                      <Link
                        href={slide.ctaHref}
                        onClick={(e) => e.stopPropagation()}
                        className="ml-2 shrink-0 font-semibold text-[#9A7B4F] hover:underline"
                      >
                        {slide.ctaLabel} &rarr;
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
