import React from "react";
import { Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const revalidate = 60;

export default async function ContactPage() {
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
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Contact &amp; Support</h1>
        <p className="mt-2 text-sm text-slate-600">
          Reach our central operations desk for property enquiries, onboarding verification,
          or partnership support.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="h-4 w-4 text-[#9A7B4F]" />
              Central Support Desk
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Email: {supportEmail}</p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              {supportPhone}
            </p>
            <div className="pt-1">
              <a
                href={`https://wa.me/${supportPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
                  "Hello Royal Estate Connect team, I need assistance with a property."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[#9A7B4F]" />
              Privacy &amp; Compliance
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600">
            All property enquiries submitted through listing pages are routed directly to
            our authorized admin team and assigned a reference ID.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
