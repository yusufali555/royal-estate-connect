import React from "react";
import { brandConfig } from "@/config/brand";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Terms &amp; Conditions</h1>
      <p>
        By accessing {brandConfig.name}, you agree to abide by our centralized brokerage
        governance, anti-leakage rules, and verification standards.
      </p>
      <h2 className="text-lg font-semibold text-slate-900">1. Listing &amp; Content Rules</h2>
      <p>
        All property submissions are subject to administrative review. Embedding direct
        phone numbers, emails, or external contact links in public descriptions or chat
        is prohibited and automatically flagged.
      </p>
      <h2 className="text-lg font-semibold text-slate-900">2. Brokerage Obligations</h2>
      <p>
        Browsing or uploading properties does not automatically create a brokerage charge.
        Brokerage obligations arise strictly from documented, accepted agreements.
      </p>
    </div>
  );
}
