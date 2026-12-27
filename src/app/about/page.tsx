import React from "react";
import { brandConfig } from "@/config/brand";
import { Card, CardContent } from "@/components/ui/Card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">About {brandConfig.name}</h1>
      <p className="text-base leading-relaxed text-slate-600">
        {brandConfig.name} is a centrally managed real estate marketplace and brokerage
        collaboration network. Unlike open classifieds portals, our platform protects
        property owners, buyers, brokers, channel partners, and builders from unverified
        contacts and unregulated data exposure.
      </p>
      <Card>
        <CardContent className="space-y-3 pt-6 text-sm text-slate-600">
          <p>
            Every property submission undergoes administrative review before becoming
            publicly discoverable. Public listings display verified specifications,
            watermarked photography, and general locality—never private phone numbers,
            emails, or exact GPS coordinates.
          </p>
          <p>
            Enquiries, site visits, partnership deals, and brokerage agreements are
            coordinated through our central operations team with full auditability.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
