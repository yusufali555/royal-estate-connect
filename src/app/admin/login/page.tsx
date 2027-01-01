"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/FormFields";
import { AlertBanner } from "@/components/ui/States";
import { InstallAdminAppButton } from "@/components/admin/InstallAdminAppButton";

export default function AdminLoginPage() {
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase environment variables are not configured.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      // Verify this account actually has Admin / Internal Staff privileges
      const checkRes = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (!checkRes.ok) {
        await supabase.auth.signOut();
        setError(
          "This account is not an Admin/Staff account. Please use the Customer Sign In page."
        );
        return;
      }

      window.location.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[85vh] flex-col items-center justify-center bg-[#0B1120] px-4 py-12">
      <Card className="w-full max-w-md border-slate-800 bg-white shadow-2xl">
        <CardHeader>
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F172A] text-[#E5C99B]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A7B4F]">
            {brandConfig.name}
          </p>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Lock className="h-4 w-4 text-slate-700" />
            Admin Command Centre Login
          </CardTitle>
          <CardDescription>
            Independent back-office sign-in for Administrators &amp; Authorized Staff only.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            <Input
              label="Admin Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@royalestateconnect.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              Sign In to Admin Centre
            </Button>
          </form>

          <InstallAdminAppButton />

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
            <Link href="/" className="font-medium text-slate-700 hover:underline">
              &larr; Public Website
            </Link>
            <Link href="/login" className="font-medium text-[#9A7B4F] hover:underline">
              Customer Sign In &rarr;
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
