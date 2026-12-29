"use client";

import React, { useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormFields";
import { AlertBanner } from "@/components/ui/States";

export function PropertyEnquiryForm({
  propertyId,
  publicListingId,
  propertyTitle,
  signedInUser = null,
}: {
  propertyId: string;
  publicListingId: string;
  propertyTitle: string;
  signedInUser?: {
    name: string;
    phone: string;
    email: string;
  } | null;
}) {
  const hasCompleteProfile = Boolean(
    signedInUser?.name?.trim() &&
      signedInUser?.phone &&
      signedInUser.phone.replace(/\D/g, "").length >= 8
  );

  const [visitorName, setVisitorName] = useState(signedInUser?.name || "");
  const [visitorPhone, setVisitorPhone] = useState(signedInUser?.phone || "");
  const [visitorEmail, setVisitorEmail] = useState(signedInUser?.email || "");
  const [budget, setBudget] = useState("");
  const [preferredContactTime, setPreferredContactTime] = useState("Morning (9 AM - 12 PM)");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enquiryCode, setEnquiryCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          visitorName,
          visitorPhone,
          visitorEmail,
          budget,
          preferredContactTime,
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to submit enquiry.");
      setEnquiryCode(json.enquiryCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit enquiry.");
    } finally {
      setLoading(false);
    }
  }

  async function handleInstantEnquiry() {
    if (!signedInUser) return;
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
          preferredContactTime,
          message:
            message.trim() ||
            `Instant enquiry from registered user for ${publicListingId}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to submit enquiry.");
      setEnquiryCode(json.enquiryCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit enquiry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
          <Lock className="h-3.5 w-3.5" />
          Centralized Enquiry Desk
        </div>
        <CardTitle>Request Property Details</CardTitle>
        <CardDescription>
          Interested in {propertyTitle} ({publicListingId})? Submit an enquiry to our
          central team.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {enquiryCode ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Enquiry Received</p>
                <p className="text-sm">
                  Your Reference ID:{" "}
                  <strong className="font-mono">{enquiryCode}</strong>
                </p>
                <p className="text-xs text-emerald-800">
                  Our authorized team will review your request and coordinate next steps.
                </p>
              </div>
            </div>
          </div>
        ) : hasCompleteProfile && signedInUser ? (
          <div className="space-y-3.5">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-slate-900">
                Sending with your saved profile:
              </p>
              <p>{signedInUser.name}</p>
              <p>{signedInUser.phone}</p>
              {signedInUser.email && <p>{signedInUser.email}</p>}
            </div>
            <Input
              label="Note / Preferred Visit Time (Optional)"
              placeholder="e.g., Tomorrow evening 5 PM"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button
              type="button"
              className="w-full"
              isLoading={loading}
              onClick={() => void handleInstantEnquiry()}
            >
              Send Instant Enquiry
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            <Input
              label="Your Name"
              required
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
            />
            <Input
              label="Phone Number"
              type="tel"
              required
              value={visitorPhone}
              onChange={(e) => setVisitorPhone(e.target.value)}
            />
            <Input
              label="Email (Optional)"
              type="email"
              value={visitorEmail}
              onChange={(e) => setVisitorEmail(e.target.value)}
            />
            <Input
              label="Your Budget"
              placeholder="e.g., ₹1.40 Crore"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
            <Select
              label="Preferred Contact Time"
              value={preferredContactTime}
              onChange={(e) => setPreferredContactTime(e.target.value)}
            >
              <option value="Morning (9 AM - 12 PM)">Morning (9 AM - 12 PM)</option>
              <option value="Afternoon (12 PM - 4 PM)">Afternoon (12 PM - 4 PM)</option>
              <option value="Evening (4 PM - 8 PM)">Evening (4 PM - 8 PM)</option>
            </Select>
            <Textarea
              label="Message"
              rows={3}
              placeholder="Any specific questions or site visit preferences..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              Submit Enquiry
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
