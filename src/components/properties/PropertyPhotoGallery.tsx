"use client";

import React, { useEffect, useState } from "react";
import { Building2, ChevronLeft, ChevronRight, ExternalLink, Maximize2, X } from "lucide-react";

interface GalleryPhoto {
  id: string;
  public_url: string | null;
}

export function PropertyPhotoGallery({
  photos,
  title,
}: {
  photos: GalleryPhoto[];
  title: string;
}) {
  const validPhotos = photos.filter((p): p is { id: string; public_url: string } =>
    Boolean(p.public_url)
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((cur) =>
          cur === null ? null : (cur + 1) % validPhotos.length
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((cur) =>
          cur === null ? null : (cur - 1 + validPhotos.length) % validPhotos.length
        );
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, validPhotos.length]);

  if (validPhotos.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-400">
        <Building2 className="h-10 w-10" />
        <p className="mt-2 text-xs">No photographs uploaded</p>
      </div>
    );
  }

  const activePhoto = activeIndex !== null ? validPhotos[activeIndex] : null;

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <div className="grid gap-2 sm:grid-cols-2">
          {validPhotos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Open photo ${idx + 1} of ${validPhotos.length}`}
              className={`group relative w-full cursor-pointer overflow-hidden bg-slate-900 text-left ${
                idx === 0 ? "sm:col-span-2 h-72 sm:h-96" : "h-48"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.public_url}
                alt={`${title} photo ${idx + 1}`}
                loading={idx === 0 ? "eager" : "lazy"}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition group-hover:bg-slate-950">
                <Maximize2 className="h-3 w-3" />
                View Photo
              </span>
            </button>
          ))}
        </div>
      </div>

      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-label="Property photo viewer"
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/92 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mb-3 flex w-full max-w-5xl items-center justify-between text-white"
          >
            <span className="text-xs font-medium text-slate-300">
              Photo {activeIndex + 1} of {validPhotos.length}
            </span>
            <div className="flex items-center gap-2">
              <a
                href={activePhoto.public_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                Open Full <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close photo viewer"
                className="cursor-pointer rounded-lg border border-white/20 bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[82vh] max-w-5xl items-center justify-center"
          >
            {validPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (activeIndex - 1 + validPhotos.length) % validPhotos.length
                  )
                }
                aria-label="Previous photo"
                className="absolute left-2 cursor-pointer rounded-full bg-slate-950/75 p-2 text-white hover:bg-slate-900"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhoto.public_url}
              alt={`${title} full view ${activeIndex + 1}`}
              className="max-h-[80vh] max-w-full rounded-xl object-contain shadow-2xl"
            />

            {validPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex + 1) % validPhotos.length)
                }
                aria-label="Next photo"
                className="absolute right-2 cursor-pointer rounded-full bg-slate-950/75 p-2 text-white hover:bg-slate-900"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
