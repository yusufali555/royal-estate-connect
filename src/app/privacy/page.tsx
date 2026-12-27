import React from "react";
import { brandConfig } from "@/config/brand";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <p>
        {brandConfig.name} enforces strict separation between public property discovery
        data and private personal, ownership, or brokerage records.
      </p>
      <h2 className="text-lg font-semibold text-slate-900">1. Public Listing Privacy</h2>
      <p>
        Public visitors never receive owner names, seller names, broker identities,
        phone numbers, WhatsApp links, email addresses, exact street addresses, or
        exact GPS coordinates.
      </p>
      <h2 className="text-lg font-semibold text-slate-900">2. Access Controls</h2>
      <p>
        Private records are protected by PostgreSQL Row Level Security (RLS), private
        storage buckets with temporary signed access, and administrative audit logging.
      </p>
    </div>
  );
}
