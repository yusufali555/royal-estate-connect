import React from "react";
import Link from "next/link";
import { brandConfig } from "@/config/brand";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 120;

export default async function PrivacyPage() {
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
          Privacy &amp; Data Protection
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective Date: January 1, 2027 &bull; Applicable to {brandConfig.name} (REX)
        </p>
      </div>

      <p>
        <strong>{brandConfig.name}</strong> (&ldquo;REX&rdquo;, &ldquo;we&rdquo;,
        &ldquo;us&rdquo;) respects your privacy and is committed to protecting your
        personal data in accordance with the Information Technology Act, 2000, the
        Information Technology (Reasonable Security Practices and Procedures and
        Sensitive Personal Data or Information) Rules, 2011, and the Digital Personal
        Data Protection Act, 2023 (&ldquo;DPDP Act&rdquo;).
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          1. Information We Collect
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Account &amp; Contact Information:</strong> Full name, email
            address, mobile phone number, city/state, and selected platform role.
          </li>
          <li>
            <strong>Property &amp; Ownership Records:</strong> Public listing
            details (locality, price, property specifications, photos) and separate
            private ownership details (full property address, owner contact details,
            and verification documents).
          </li>
          <li>
            <strong>Enquiries, Requirements &amp; Site Visits:</strong> Property
            requirements, budgets, enquiry messages, and site-visit schedules.
          </li>
          <li>
            <strong>Assistant Queries:</strong> Text or voice queries submitted to
            help search properties or prepare a listing draft.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          2. Zero-Spam Public Listing Privacy
        </h2>
        <p>
          {brandConfig.name} enforces strict separation between public property
          discovery data and private personal or ownership records. Public visitors
          never receive owner names, seller/broker identities, phone numbers,
          WhatsApp links, email addresses, exact house/street addresses, or exact
          map coordinates.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          3. How We Use Your Information
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            To match buyer/tenant requirements with verified properties and coordinate
            approved enquiries and site visits.
          </li>
          <li>
            To send service notifications (listing approvals, 30-day availability
            refresh reminders, and matching property alerts).
          </li>
          <li>
            To prevent spam, fraud, and contact-leakage or circumvention attempts, and
            to maintain documented brokerage records.
          </li>
          <li>
            <strong>No Sale of Contact Data:</strong> We never sell, rent, or trade
            your phone number or email address to third-party telemarketers.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          4. Data Security &amp; Safeguards
        </h2>
        <p>
          We protect your personal and property records using encrypted connections
          (HTTPS), strict authorized-staff access controls, and isolated storage for
          private documents.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          5. Information Sharing
        </h2>
        <p>
          Private contact and ownership details are accessed only by authorized
          internal team members to verify listings, screen enquiries, and coordinate
          site visits or documented deals. We may also use trusted hosting, database,
          and communication service providers strictly to operate the Platform under
          confidentiality obligations, or disclose information when required by law.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          6. Cookies &amp; Local Storage
        </h2>
        <p>
          We use essential browser cookies and local storage solely to keep you signed
          in, remember your language preference (English, Hindi, Gujarati), and
          support app layout preferences. We do not use invasive third-party ad
          tracking cookies.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          7. Data Retention &amp; Your Rights
        </h2>
        <p>
          You may access, update, or request deletion/deactivation of your personal
          profile and listings at any time by contacting our support desk. Certain
          transaction, verification, and compliance records may be retained as
          required under applicable Indian laws or for resolved brokerage records.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-1.5">
        <h2 className="text-base font-semibold text-slate-900">
          8. Grievance Officer &amp; Support Contact
        </h2>
        <p className="text-xs text-slate-600">
          For data access, correction, deletion requests, or privacy concerns:
        </p>
        <p className="text-xs font-medium text-slate-800">
          Email: {supportEmail} &bull; Phone / WhatsApp: {supportPhone}
        </p>
        <p className="pt-1 text-xs">
          See also our{" "}
          <Link href="/terms" className="font-semibold text-[#9A7B4F] hover:underline">
            Terms &amp; Conditions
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
