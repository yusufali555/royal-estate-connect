import React from "react";
import { Card, CardContent } from "@/components/ui/Card";

const STEPS = [
  {
    step: "01",
    title: "Submit & Verify",
    desc: "Owners, brokers, or builders submit properties with private ownership records. Admin staff verify details before publishing.",
  },
  {
    step: "02",
    title: "Private Public Discovery",
    desc: "Visitors browse approved listings with photographs, specifications, and general locality—with zero public identity or contact leakage.",
  },
  {
    step: "03",
    title: "Centralized Enquiries & Matching",
    desc: "Visitors submit enquiries and buyers submit requirements. Our team qualifies leads, matches inventory, and coordinates site visits.",
  },
  {
    step: "04",
    title: "Structured Deals & Brokerage",
    desc: "Verified brokers and channel partners collaborate via Deal IDs with documented brokerage agreements and transparent settlements.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">How It Works</h1>
        <p className="mt-2 text-sm text-slate-600">
          A four-stage centralized workflow designed for privacy, trust, and deal closure.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {STEPS.map((s) => (
          <Card key={s.step}>
            <CardContent className="space-y-2 pt-6">
              <span className="font-mono text-xs font-bold text-[#9A7B4F]">
                STEP {s.step}
              </span>
              <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
              <p className="text-sm text-slate-600">{s.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
