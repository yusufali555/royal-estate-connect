import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import {
  calculatePropertyMatchScore,
  type MatchableRequirement,
} from "@/lib/matching/scoreEngine";
import type { PropertyCategory, PublicProperty } from "@/types/database";

interface RequirementBody {
  requirementType: "buyer" | "tenant";
  preferredCity: string;
  preferredLocality?: string;
  budgetMin?: number | null;
  budgetMax: number;
  propertyCategory: string;
  bedrooms?: number | null;
  minAreaSqft?: number | null;
  furnishing?: string | null;
  timeline?: string;
  additionalNotes?: string;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = (await request.json()) as RequirementBody;
  if (!body.preferredCity?.trim() || !body.budgetMax || body.budgetMax <= 0) {
    return NextResponse.json(
      { error: "Preferred city and maximum budget are required." },
      { status: 400 }
    );
  }

  const table =
    body.requirementType === "tenant" ? "tenant_requirements" : "buyer_requirements";
  const expectedIntent = body.requirementType === "tenant" ? "rent" : "sale";

  // Auto-match against published public-safe properties
  const { data: propsData } = await supabase
    .from("properties")
    .select(PUBLIC_PROPERTY_SELECT)
    .eq("status", "published")
    .eq("intent", expectedIntent)
    .is("deleted_at", null)
    .limit(100);

  const matchReq: MatchableRequirement = {
    preferred_city: body.preferredCity.trim(),
    preferred_locality: body.preferredLocality?.trim() || null,
    budget_min: body.budgetMin ?? null,
    budget_max: Number(body.budgetMax),
    property_category: (body.propertyCategory || "residential_apartment") as PropertyCategory,
    bedrooms: body.bedrooms ?? null,
    min_area_sqft: body.minAreaSqft ?? null,
    furnishing: body.furnishing || null,
  };

  const matches = ((propsData ?? []) as PublicProperty[])
    .map((p) => calculatePropertyMatchScore(matchReq, p))
    .filter((m) => m.score >= 40)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const initialStatus = matches.length > 0 ? "matched" : "submitted";

  const { data, error } = await supabase
    .from(table)
    .insert({
      user_id: user.id,
      preferred_city: body.preferredCity.trim(),
      preferred_locality: body.preferredLocality?.trim() || null,
      budget_min: body.budgetMin ?? null,
      budget_max: body.budgetMax,
      property_category: body.propertyCategory || "residential_apartment",
      bedrooms: body.bedrooms ?? null,
      min_area_sqft: body.minAreaSqft ?? null,
      furnishing: body.furnishing || null,
      timeline: body.timeline?.trim() || null,
      additional_notes: body.additionalNotes?.trim() || null,
      status: initialStatus,
    })
    .select("id, requirement_code")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to save requirement." },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: `${body.requirementType}_requirement_submitted`,
    entity_type: table,
    entity_id: data.id,
    metadata: {
      requirement_code: data.requirement_code,
      auto_matches_found: matches.length,
    },
  });

  return NextResponse.json({
    id: data.id,
    requirementCode: data.requirement_code,
    matchesCount: matches.length,
  });
}
