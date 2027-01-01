import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 120;

export default async function TermsPage() {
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
          Legal &amp; Platform Governance
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: January 1, 2027 &bull; Applicable to {brandConfig.name} (REX)
        </p>
      </div>

      <p>
        These Terms &amp; Conditions (&ldquo;Terms&rdquo;) govern your access to and use
        of <strong>{brandConfig.name}</strong> (&ldquo;REX&rdquo;, &ldquo;Platform&rdquo;,
        &ldquo;we&rdquo;, &ldquo;us&rdquo;). By creating an account, browsing listings,
        submitting a property, posting a requirement, or interacting with our team, you
        agree to be bound by these Terms under the Indian Contract Act, 1872 and the
        Information Technology Act, 2000.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          1. Platform Role &amp; Intermediary Status
        </h2>
        <p>
          {brandConfig.name} operates as a curated real estate facilitation,
          requirement-matching, and brokerage-governance platform. Unless explicitly
          documented in a separate written agreement, {brandConfig.name} is not a
          party to any underlying sale deed, agreement to sell, leave-and-license
          agreement, or lease executed between buyers, sellers, tenants, builders, or
          third-party brokers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          2. Eligibility &amp; Account Integrity
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            You must be at least 18 years of age and legally competent to contract under
            Indian law to register or submit listings/requirements.
          </li>
          <li>
            You agree to provide accurate, complete, and up-to-date registration
            details, including a valid mobile number and email address.
          </li>
          <li>
            Professional accounts (Channel Partners, Builders, and Brokers) are
            subject to verification and ongoing compliance checks.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          3. Listing Policy, Brokerage &amp; Commission Governance
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Free Listing &amp; 0% Seller Brokerage:</strong> Genuine property
            owners and listers may submit properties free of cost, with 0% brokerage
            charged from sellers/listers unless a special mandate is separately agreed
            in writing.
          </li>
          <li>
            <strong>Tenant Brokerage Offer:</strong> Eligible tenants with monthly
            rental budgets up to ₹8,000 qualify for our 50% tenant brokerage structure
            subject to documented deal terms. Standard agreed brokerage applies to
            other transactions.
          </li>
          <li>
            <strong>Referrers &amp; Brokers:</strong> Uploading a property lead or
            referring a client does not create an automatic payment entitlement.
            Commission or revenue-share eligibility arises strictly upon a documented
            deal closure recorded on {brandConfig.name} and verified receipt of the
            applicable brokerage.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          4. Anti-Leakage &amp; Non-Circumvention (Anti-Bypass)
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Zero Contact Leakage:</strong> Embedding personal phone numbers,
            emails, WhatsApp links, social media handles, exact house/flat numbers, or
            direct map links inside public descriptions, titles, or uploaded images is
            strictly prohibited and subject to automated redaction or listing rejection.
          </li>
          <li>
            <strong>Non-Circumvention:</strong> Where {brandConfig.name} introduces a
            buyer, tenant, owner, or broker, the parties agree not to bypass or
            circumvent the Platform to conclude a transaction directly with the intent
            of avoiding agreed brokerage. Any confirmed circumvention entitles{" "}
            {brandConfig.name} to recover the full applicable brokerage, forfeit any
            pending referral payouts, and permanently terminate the offending accounts.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          5. Verification vs. Independent Legal Due Diligence
        </h2>
        <p>
          An &ldquo;Admin Verified&rdquo; badge indicates that our team has performed
          basic screening and confirmation of the listing submission. It does{" "}
          <strong>not</strong> constitute a legal title certificate, structural audit,
          or RERA/government guarantee. Buyers and tenants are solely responsible for
          conducting independent legal title searches, encumbrance checks, RERA
          verification, and physical property inspections before paying any token or
          advance amount.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          6. Prohibited Conduct &amp; Platform Security
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Submitting fake, duplicate, already-sold, or misleadingly priced listings is
            prohibited.
          </li>
          <li>
            Automated scraping, bulk harvesting, unauthorized probing, reverse
            engineering, or misuse of platform APIs, endpoints, or automated assistants
            is strictly prohibited.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          7. REX AI Assistant Disclaimer
        </h2>
        <p>
          REX AI responses, property suggestions, voice outputs, and price indicators
          are provided strictly for informational convenience and do not constitute
          legal, financial, valuation, or binding contractual advice.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          8. Listing Refresh, Suspension &amp; Termination
        </h2>
        <p>
          Published listings are subject to periodic 30-day availability reviews and
          must be refreshed or marked sold/rented promptly. {brandConfig.name} reserves
          the right to edit, pause, unlist, or terminate any listing or user account
          that violates these Terms, privacy rules, or applicable law.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          9. Limitation of Liability &amp; Indemnity
        </h2>
        <p>
          To the maximum extent permitted by law, {brandConfig.name} shall not be
          liable for indirect, incidental, or consequential damages, token-money
          disputes, title defects, or actions/omissions of property owners, buyers,
          tenants, builders, or external brokers. You agree to indemnify{" "}
          {brandConfig.name} against claims arising from inaccurate information,
          unauthorized listings, or breach of these Terms by you.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          10. Governing Law &amp; Jurisdiction
        </h2>
        <p>
          These Terms are governed by the laws of <strong>India</strong>. Any dispute
          arising out of or in connection with these Terms shall be subject to the
          exclusive jurisdiction of the competent courts in{" "}
          <strong>Ahmedabad, Gujarat</strong>.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-1.5">
        <h2 className="text-base font-semibold text-slate-900">
          11. Grievance &amp; Support Contact
        </h2>
        <p className="text-xs text-slate-600">
          For legal notices, takedown requests, privacy concerns, or support:
        </p>
        <p className="text-xs font-medium text-slate-800">
          Email: {supportEmail} &bull; Phone / WhatsApp: {supportPhone}
        </p>
        <p className="pt-1 text-xs">
          See also our{" "}
          <Link href="/privacy" className="font-semibold text-[#9A7B4F] hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/contact" className="font-semibold text-[#9A7B4F] hover:underline">
            Contact &amp; Support
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
