import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";
import { SEO_LOCALITIES } from "@/config/localities";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { T } from "@/components/i18n/LanguageProvider";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo variant="dark" showTagline={false} />
            <p className="text-xs leading-relaxed text-slate-400">
              <T k="footer.tagline" />
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              <T k="footer.marketplace" />
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/buy" prefetch={false} className="hover:text-white"><T k="footer.buyProps" /></Link></li>
              <li><Link href="/rent" prefetch={false} className="hover:text-white"><T k="footer.rentProps" /></Link></li>
              <li><Link href="/commercial" prefetch={false} className="hover:text-white"><T k="nav.commercial" /></Link></li>
              <li><Link href="/land-plots" prefetch={false} className="hover:text-white"><T k="nav.landPlots" /></Link></li>
              <li><Link href="/projects" prefetch={false} className="hover:text-white"><T k="nav.projects" /></Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              <T k="footer.network" />
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/register?role=owner" prefetch={false} className="hover:text-white"><T k="home.ctaListBtn" /></Link></li>
              <li><Link href="/register?role=buyer" prefetch={false} className="hover:text-white"><T k="home.ctaReqBtn" /></Link></li>
              <li><Link href="/register?role=broker" prefetch={false} className="hover:text-white"><T k="home.joinBroker" /></Link></li>
              <li><Link href="/register?role=channel_partner" prefetch={false} className="hover:text-white"><T k="home.becomeCp" /></Link></li>
              <li><Link href="/register?role=builder" prefetch={false} className="hover:text-white"><T k="footer.builderOnboarding" /></Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              <T k="footer.company" />
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" prefetch={false} className="hover:text-white"><T k="footer.about" /></Link></li>
              <li><Link href="/how-it-works" prefetch={false} className="hover:text-white"><T k="nav.howItWorks" /></Link></li>
              <li><Link href="/contact" prefetch={false} className="hover:text-white"><T k="footer.contact" /></Link></li>
              <li><Link href="/privacy" prefetch={false} className="hover:text-white"><T k="footer.privacy" /></Link></li>
              <li><Link href="/terms" prefetch={false} className="hover:text-white"><T k="footer.terms" /></Link></li>
              <li><Link href="/broker-agreement" prefetch={false} className="hover:text-white">Broker Agreement</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-800/80 pt-5 text-xs text-slate-400">
          <span className="font-semibold text-slate-300">Popular Areas:</span>
          {SEO_LOCALITIES.map((loc) => (
            <Link
              key={loc.slug}
              href={`/areas/${loc.slug}`}
              prefetch={false}
              className="hover:text-white"
            >
              {loc.name}
            </Link>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; 2026 {brandConfig.name}. All rights reserved.</p>
          <p>Centralized Real Estate Marketplace &amp; Brokerage Network</p>
        </div>
      </div>
    </footer>
  );
}
