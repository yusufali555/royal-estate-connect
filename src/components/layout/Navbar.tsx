"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, X } from "lucide-react";
import { PUBLIC_NAV_LINKS } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { GetRexAppButton } from "@/components/pwa/GetRexAppButton";
import { LanguageSwitcher, useLanguage } from "@/components/i18n/LanguageProvider";
import type { TranslationKey } from "@/lib/i18n/translations";

const NAV_KEY_BY_HREF: Record<string, TranslationKey> = {
  "/buy": "nav.buy",
  "/rent": "nav.rent",
  "/commercial": "nav.commercial",
  "/land-plots": "nav.landPlots",
  "/projects": "nav.projects",
  "/how-it-works": "nav.howItWorks",
};

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center">
          <BrandLogo variant="light" showTagline />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {PUBLIC_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
            >
              {NAV_KEY_BY_HREF[link.href] ? t(NAV_KEY_BY_HREF[link.href]) : link.label}
            </Link>
          ))}
          <Link
            href="/dashboard/liked"
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 transition hover:text-rose-600"
          >
            <Heart className="h-3.5 w-3.5 text-rose-500" />
            Liked
          </Link>
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageSwitcher compact />
          <GetRexAppButton />
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {t("nav.signIn")}
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            {t("nav.register")}
          </Link>
          <Link
            href="/register?role=owner"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {t("nav.listProperty")}
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col space-y-2">
            {PUBLIC_NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {NAV_KEY_BY_HREF[link.href] ? t(NAV_KEY_BY_HREF[link.href]) : link.label}
              </Link>
            ))}
            <Link
              href="/dashboard/liked"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Heart className="h-4 w-4 text-rose-500" />
              Liked Properties
            </Link>
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            <div className="flex justify-center">
              <GetRexAppButton />
            </div>
            <div className="grid grid-cols-2 gap-2">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-800"
            >
              {t("nav.signIn")}
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-semibold text-white"
            >
              {t("nav.register")}
            </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
