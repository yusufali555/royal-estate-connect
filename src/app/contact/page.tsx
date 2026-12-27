import React from "react";
import { Mail, Phone, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function ContactPage() {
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
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>Email: {brandConfig.supportEmail}</p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              {brandConfig.supportPhone}
            </p>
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
