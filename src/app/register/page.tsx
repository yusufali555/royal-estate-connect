"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { REGISTERABLE_ROLES, brandConfig } from "@/config/brand";
import { isLikelyFakePhone } from "@/lib/ai/concierge";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/FormFields";
import { AlertBanner } from "@/components/ui/States";
import { LanguageSwitcher } from "@/components/i18n/LanguageProvider";

function RegisterForm() {
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role");
  const validInitialRole = REGISTERABLE_ROLES.some((r) => r.value === initialRoleParam)
    ? (initialRoleParam as Exclude<UserRole, "admin" | "staff">)
    : "buyer";

  const configured = isSupabaseConfigured();

  const [selectedRole, setSelectedRole] =
    useState<Exclude<UserRole, "admin" | "staff">>(validInitialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedAgreement, setAcceptedAgreement] = useState(false);
  const [loading, setLoading] = useState(false);

  const isPartnerRole =
    selectedRole === "broker" ||
    selectedRole === "channel_partner" ||
    selectedRole === "builder";
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedRoleInfo = REGISTERABLE_ROLES.find((r) => r.value === selectedRole);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!configured) {
      setError(
        "Supabase environment variables are not configured yet. Copy .env.example to .env.local and add your Supabase credentials."
      );
      return;
    }

    if (fullName.trim().length < 2) {
      setError("Please enter your full legal name.");
      return;
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || isLikelyFakePhone(phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (isPartnerRole && !acceptedAgreement) {
      setError(
        "Please accept the Broker & Referrer Partnership Agreement to register for this role."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const signUpPromise = supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            requested_role: selectedRole,
            ...(isPartnerRole
              ? { accepted_broker_agreement_at: new Date().toISOString() }
              : {}),
          },
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        window.setTimeout(
          () =>
            reject(
              new Error(
                "Registration request timed out. Please check your internet connection and try again."
              )
            ),
          15000
        )
      );

      const { data, error: signUpError } = await Promise.race([
        signUpPromise,
        timeoutPromise,
      ]);

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        window.location.replace("/");
        return;
      }

      setSuccessMessage(
        selectedRoleInfo?.requiresApproval
          ? "Account created! Please verify your email. Professional roles (Channel Partner, Builder) require Admin verification before full network access."
          : "Account created! Please check your email to confirm your address, then sign in."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete registration.");
    } finally {
      setLoading(false);
    }
  }

  function renderRegistrationCard(showLanguageSwitcher: boolean) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Create {selectedRoleInfo?.label} Account</CardTitle>
          <CardDescription>
            {selectedRoleInfo?.requiresApproval
              ? "Channel Partner & Builder accounts enter quick verification review."
              : "Instant home page access as soon as you register."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {showLanguageSwitcher && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <LanguageSwitcher showLabel />
            </div>
          )}
          {!configured && (
            <AlertBanner variant="warning" title="Database Connection Pending">
              Configure <code className="font-mono text-xs">.env.local</code> with your
              Supabase URL and anon key to enable live registration.
            </AlertBanner>
          )}

          {error && <AlertBanner variant="error">{error}</AlertBanner>}

          {successMessage ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
                <div className="space-y-2">
                  <p className="font-semibold">Registration Submitted</p>
                  <p className="text-sm text-emerald-800">{successMessage}</p>
                  <div className="pt-2">
                    <Link
                      href="/login"
                      className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Go to Sign In
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full legal name"
                name="fullName"
                autoComplete="name"
                placeholder="Enter your full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                helperText="Kept strictly private—never shown on public property listings."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Email address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  label="Mobile number *"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  minLength={10}
                  placeholder="+91 98250 11223"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  helperText="Compulsory — kept private and used only by Admin for verification & coordination."
                />
              </div>
              <Input
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                placeholder="Minimum 8 characters"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              {isPartnerRole && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={acceptedAgreement}
                    onChange={(e) => setAcceptedAgreement(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#9A7B4F]"
                  />
                  <span>
                    I have read and accept the{" "}
                    <Link
                      href="/broker-agreement"
                      target="_blank"
                      className="font-semibold text-[#9A7B4F] underline"
                    >
                      Broker &amp; Referrer Partnership Agreement
                    </Link>{" "}
                    (12-month non-circumvention &amp; closed-deal payout rules).
                  </span>
                </label>
              )}

              <p className="text-xs text-slate-500">
                By registering, you agree to our{" "}
                <Link href="/terms" className="underline hover:text-slate-800">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="underline hover:text-slate-800">
                  Privacy Policy
                </Link>
                .
              </p>

              <Button type="submit" className="w-full" size="lg" isLoading={loading}>
                Register as {selectedRoleInfo?.label}
              </Button>
            </form>
          )}

          <div className="pt-2 text-center text-sm text-slate-600">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-slate-900 hover:underline">
              Sign in here
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
          <Building2 className="h-3.5 w-3.5 text-[#9A7B4F]" />
          Role-Based Network Onboarding
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Join {brandConfig.name}
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Select your primary role below. Your identity and contact details remain strictly
          private from public visitors. Additional roles can be requested later with Admin approval.
        </p>

        {/* Mobile: Language Switcher once at top before role cards */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 lg:hidden">
          <LanguageSwitcher showLabel />
        </div>

        <div className="space-y-3 pt-2">
          {REGISTERABLE_ROLES.map((role) => {
            const active = selectedRole === role.value;
            return (
              <div
                key={role.value}
                className={`overflow-hidden rounded-xl border transition ${
                  active
                    ? "border-slate-900 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedRole(role.value)}
                  className={`w-full p-3.5 text-left transition cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-white text-slate-800 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{role.label}</span>
                    <div className="flex items-center gap-1.5">
                      {role.requiresApproval && (
                        <Badge variant={active ? "bronze" : "warning"}>Admin Verified</Badge>
                      )}
                      <span className="lg:hidden">
                        {active ? (
                          <ChevronUp className="h-4 w-4 text-slate-300" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </span>
                    </div>
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      active ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {role.description}
                  </p>
                </button>

                {/* Mobile: Registration form rendered directly inside the active role card */}
                {active && (
                  <div className="border-t border-slate-200 bg-white p-3 lg:hidden">
                    {renderRegistrationCard(false)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop: Side-by-side registration form */}
      <div className="hidden lg:col-span-7 lg:block">
        {renderRegistrationCard(true)}
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="px-4 py-12 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="text-center text-sm text-slate-500">Loading registration...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
