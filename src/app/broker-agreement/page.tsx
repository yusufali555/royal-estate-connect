import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 120;

export default async function BrokerAgreementPage() {
  let supportEmail: string = brandConfig.supportEmail;
  let supportPhone: string = brandConfig.supportPhone;

  const supabase = await createClient();
  if (supabase) {
    const { data } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "contact_details")
      .maybeSingle();
    const val = (data?.value as { email?: string; phone?: string } | null) ?? null;
    if (val?.email) supportEmail = val.email;
    if (val?.phone) supportPhone = val.phone;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
          Partner &amp; Referrer Governance
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Broker &amp; Referrer Partnership Agreement
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: January 1, 2027 &bull; Between {brandConfig.name} (REX) and
          Registered Brokers, Referrers &amp; Channel Partners
        </p>
      </div>

      <p>
        This Broker &amp; Referrer Partnership Agreement (&ldquo;Agreement&rdquo;)
        is a legally binding electronic contract under the Indian Contract Act, 1872
        and Section 10A of the Information Technology Act, 2000 between{" "}
        <strong>{brandConfig.name}</strong> (&ldquo;REX&rdquo;) and you
        (&ldquo;Partner&rdquo;). By registering as a Broker, Property Referrer,
        Channel Partner, or Builder, or by submitting a commission-eligible listing,
        you accept these terms.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          1. Independent Status (No Employment or Agency)
        </h2>
        <p>
          Partner operates strictly as an independent property referrer or independent
          real estate broker. Nothing in this Agreement creates an employment
          relationship, partnership firm, joint venture, or authority for Partner to
          sign contracts, collect token money or advances, or make binding legal
          commitments on behalf of {brandConfig.name}.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          2. Authenticity &amp; Owner Consent Warranty
        </h2>
        <p>
          Partner warrants that every property, asking price, specification, and
          photograph submitted is genuine, accurate, and shared with the property
          owner&apos;s knowledge and permission. Duplicate, fake, or unauthorized
          listings will be removed immediately and may result in account suspension.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          3. Commission &amp; Payout Eligibility (&ldquo;Closed &amp; Cleared&rdquo; Rule)
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Submitting a property lead, owner contact, or buyer/tenant introduction
            does <strong>not</strong> create any automatic or upfront payment
            entitlement.
          </li>
          <li>
            Commission or referral share is earned strictly when: (a) the transaction
            is documented and closed through {brandConfig.name}, (b) the agreed
            brokerage is actually received and cleared in {brandConfig.name}&apos;s
            designated bank account, and (c) the split is recorded in our Deal &amp;
            Brokerage ledger.
          </li>
          <li>
            Agreed splits (such as 50/50, 3-party, or custom documented splits) are
            calculated on net brokerage received, subject to applicable statutory
            taxes and TDS deductions under the Income Tax Act, 1961.
          </li>
          <li>
            <strong>0% Seller Brokerage Policy:</strong> Partner shall not demand or
            collect any undisclosed brokerage from sellers or listers where{" "}
            {brandConfig.name} has offered 0% seller brokerage.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          4. Strict Non-Circumvention &amp; Anti-Bypass (12 Months)
        </h2>
        <p>
          Partner agrees not to bypass {brandConfig.name}, contact introduced clients
          independently to close transactions outside the Platform, or share{" "}
          {brandConfig.name} client or owner leads with third parties for{" "}
          <strong>12 months</strong> from the date of introduction. Any confirmed
          circumvention results in immediate forfeiture of all pending payouts,
          permanent account termination, and liability for {brandConfig.name}&apos;s
          lost brokerage.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          5. Zero Contact-Leakage &amp; Confidentiality
        </h2>
        <p>
          Partner shall not insert phone numbers, emails, WhatsApp links, social
          handles, or exact street/GPS locations into public listing fields or
          uploaded photos. All client and owner details shared by {brandConfig.name}{" "}
          during coordinated site visits are strictly confidential and may not be
          stored or reused outside that visit.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          6. RERA &amp; Tax Compliance
        </h2>
        <p>
          Where required under the Real Estate (Regulation and Development) Act, 2016
          (RERA), professional brokers and channel partners must maintain valid RERA
          registration. Partner is solely responsible for their own GST, income tax,
          and statutory filings.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          7. Termination, Governing Law &amp; Jurisdiction
        </h2>
        <p>
          {brandConfig.name} may suspend or terminate Partner access immediately for
          fraud, spam, client misconduct, or breach of Non-Circumvention. This
          Agreement is governed by the laws of <strong>India</strong>, with exclusive
          jurisdiction of the competent courts in{" "}
          <strong>Ahmedabad, Gujarat</strong>.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-1.5">
        <h2 className="text-base font-semibold text-slate-900">
          Partner Support &amp; Compliance Desk
        </h2>
        <p className="text-xs font-medium text-slate-800">
          Email: {supportEmail} &bull; Phone / WhatsApp: {supportPhone}
        </p>
        <p className="pt-1 text-xs">
          See also our{" "}
          <Link href="/terms" className="font-semibold text-[#9A7B4F] hover:underline">
            Terms &amp; Conditions
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-semibold text-[#9A7B4F] hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
