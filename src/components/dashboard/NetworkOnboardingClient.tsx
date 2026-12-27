"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/FormFields";
import { AlertBanner } from "@/components/ui/States";

export function NetworkOnboardingClient() {
  const router = useRouter();
  const [profileType, setProfileType] = useState<"broker" | "channel_partner" | "builder">("broker");
  const [organizationName, setOrganizationName] = useState("");
  const [reraNumber, setReraNumber] = useState("");
  const [cities, setCities] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      const res = await fetch("/api/network/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileType,
          organizationName,
          reraNumber,
          cities,
          experienceYears: experienceYears ? Number(experienceYears) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save profile.");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error saving profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Professional Verification Profile</CardTitle>
        <CardDescription>
          Submit your Broker, Channel Partner, or Builder credentials for Admin verification.
          Your identity remains private to the public.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <AlertBanner variant="error">{error}</AlertBanner>}
        {saved && (
          <AlertBanner variant="success">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              Professional profile submitted for Admin verification.
            </span>
          </AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Professional Role"
            value={profileType}
            onChange={(e) =>
              setProfileType(e.target.value as "broker" | "channel_partner" | "builder")
            }
          >
            <option value="broker">Independent Broker</option>
            <option value="channel_partner">Channel Partner</option>
            <option value="builder">Builder / Developer</option>
          </Select>

          <Input
            label="Firm / Agency / Company Name"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="RERA Registration Number"
              placeholder="e.g., A5180000XXXX"
              value={reraNumber}
              onChange={(e) => setReraNumber(e.target.value)}
            />
            <Input
              label="Operating Cities (comma-separated)"
              placeholder="e.g., Mumbai, Pune"
              value={cities}
              onChange={(e) => setCities(e.target.value)}
            />
          </div>
          {profileType === "broker" && (
            <Input
              label="Years of Experience"
              type="number"
              min={0}
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
            />
          )}

          <Button type="submit" isLoading={loading}>
            Submit for Verification
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
