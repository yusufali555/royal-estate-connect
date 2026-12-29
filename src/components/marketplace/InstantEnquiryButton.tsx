"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function InstantEnquiryButton({
  propertyId,
  publicListingId,
  signedInUser,
}: {
  propertyId: string;
  publicListingId: string;
  signedInUser: {
    name: string;
    phone: string;
    email: string;
  } | null;
}) {
  const [loading, setLoading] = useState(false);
  const [enquiryCode, setEnquiryCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasCompleteProfile = Boolean(
    signedInUser?.name?.trim() &&
      signedInUser?.phone &&
      signedInUser.phone.replace(/\D/g, "").length >= 8
  );

  async function handleClick() {
    if (!hasCompleteProfile || !signedInUser) {
      document
        .getElementById("enquiry-desk")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          visitorName: signedInUser.name,
          visitorPhone: signedInUser.phone,
          visitorEmail: signedInUser.email,
          message: `Instant enquiry from registered user for ${publicListingId}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to send enquiry.");
      setEnquiryCode(json.enquiryCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send enquiry.");
    } finally {
      setLoading(false);
    }
  }

  if (enquiryCode) {
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        <span>Enquiry Sent ({enquiryCode})</span>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        size="sm"
        isLoading={loading}
        leftIcon={<Send className="h-3.5 w-3.5" />}
        onClick={() => void handleClick()}
        className="w-full sm:w-auto"
      >
        Send Instant Enquiry
      </Button>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
