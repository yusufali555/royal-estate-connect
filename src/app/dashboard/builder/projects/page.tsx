"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/FormFields";
import { AlertBanner } from "@/components/ui/States";

export default function BuilderProjectsPage() {
  const [projectName, setProjectName] = useState("");
  const [reraNumber, setReraNumber] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [description, setDescription] = useState("");
  const [commissionTermsPrivate, setCommissionTermsPrivate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projectCode, setProjectCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setProjectCode(null);
    setLoading(true);
    try {
      const res = await fetch("/api/builder/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName,
          reraNumber,
          city,
          locality,
          description,
          commissionTermsPrivate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to submit project.");
      setProjectCode(json.projectCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error submitting project.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Submit Builder Project</h1>
          <p className="mt-1 text-sm text-slate-500">
            Confidential channel partner commission terms are never shown to public visitors.
          </p>
        </div>
        <Link href="/dashboard/network" className="text-xs font-semibold text-slate-700 hover:underline">
          &larr; Network Onboarding
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New Project Submission</CardTitle>
          <CardDescription>Requires verified Builder profile and Admin approval.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <AlertBanner variant="error">{error}</AlertBanner>}
          {projectCode && (
            <AlertBanner variant="success">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Project submitted! Code: <strong className="font-mono">{projectCode}</strong>
              </span>
            </AlertBanner>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Project Name"
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
              <Input
                label="RERA Project Number"
                value={reraNumber}
                onChange={(e) => setReraNumber(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
              <Input
                label="Locality"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
              />
            </div>
            <Textarea
              label="Project Overview"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Textarea
              label="Authorised Channel Partner Commission Terms (Private)"
              rows={2}
              placeholder="Only visible to Admin and verified Channel Partners..."
              value={commissionTermsPrivate}
              onChange={(e) => setCommissionTermsPrivate(e.target.value)}
            />
            <Button type="submit" isLoading={loading}>
              Submit Project for Verification
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
