"use client";

import React, { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";

export function ApproximateLocationMap({
  lat,
  lng,
  locality,
  city,
}: {
  lat: number | null;
  lng: number | null;
  locality: string;
  city: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lat === null || lng === null || !containerRef.current) return;

    let mapInstance: import("leaflet").Map | null = null;
    let cancelled = false;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      mapInstance = L.map(containerRef.current, {
        center: [lat!, lng!],
        zoom: 13,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(mapInstance);

      // Approximate 1km privacy circle — never an exact pin
      L.circle([lat!, lng!], {
        color: "#0f172a",
        fillColor: "#9a7b4f",
        fillOpacity: 0.22,
        radius: 1000,
      }).addTo(mapInstance);
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [lat, lng]);

  if (lat === null || lng === null) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-center p-4">
        <MapPin className="h-5 w-5 text-[#9A7B4F]" />
        <p className="mt-2 text-sm font-medium text-slate-800">
          Approximate Area: {locality}, {city}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Exact street address and coordinates are shared only after verified enquiry.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />
      <div
        ref={containerRef}
        className="h-64 w-full rounded-xl border border-slate-200 z-10"
      />
      <p className="text-xs text-slate-500">
        Shaded circle indicates approximate locality ({locality}, {city}). Exact address is
        kept confidential.
      </p>
    </div>
  );
}
