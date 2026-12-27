import React from "react";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { brandConfig } from "@/config/brand";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <Building2 className="h-5 w-5 text-[#9A7B4F]" />
              <span className="text-base font-bold">{brandConfig.name}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              {brandConfig.tagline}. Public discovery with centrally governed privacy,
              verified listings, and structured brokerage collaboration.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Marketplace
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/buy" className="hover:text-white">Buy Properties</Link></li>
              <li><Link href="/rent" className="hover:text-white">Rent Properties</Link></li>
              <li><Link href="/commercial" className="hover:text-white">Commercial</Link></li>
              <li><Link href="/land-plots" className="hover:text-white">Land &amp; Plots</Link></li>
              <li><Link href="/projects" className="hover:text-white">New Projects</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Network &amp; Partners
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/register?role=owner" className="hover:text-white">List Your Property</Link></li>
              <li><Link href="/register?role=buyer" className="hover:text-white">Submit Buyer Requirement</Link></li>
              <li><Link href="/register?role=broker" className="hover:text-white">Join as Broker</Link></li>
              <li><Link href="/register?role=channel_partner" className="hover:text-white">Become a Channel Partner</Link></li>
              <li><Link href="/register?role=builder" className="hover:text-white">Builder Onboarding</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Company &amp; Governance
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white">About Platform</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact &amp; Support</Link></li>
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; 2026 {brandConfig.name}. All rights reserved.</p>
          <p>Centralized Real Estate Marketplace &amp; Brokerage Network</p>
        </div>
      </div>
    </footer>
  );
}
