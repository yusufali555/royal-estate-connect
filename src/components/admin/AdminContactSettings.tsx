"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { AlertBanner } from "@/components/ui/States";

export function AdminContactSettings({
  initialEmail,
  initialPhone,
  canEdit,
}: {
  initialEmail: string;
  initialPhone: string;
  canEdit: boolean;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to save contact details.");
        return;
      }
      setSavedMsg("Official support contact details updated on /contact.");
    } catch {
      setError("Network error while saving contact details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Mail className="h-4 w-4 text-[#9A7B4F]" />
          Public Contact &amp; Support Details
        </CardTitle>
        <CardDescription>
          Shown on the public Contact &amp; Support page.{" "}
          {canEdit
            ? "Edit and save anytime."
            : "Only Super Admins can update these details."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <AlertBanner variant="error">{error}</AlertBanner>}
        {savedMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}
        <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Support Email
            </label>
            <input
              type="email"
              required
              disabled={!canEdit}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Support Mobile
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                required
                disabled={!canEdit}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>
          {canEdit && (
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" size="sm" isLoading={saving}>
                Save Contact Details
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
