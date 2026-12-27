import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
      status: "submitted",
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
    metadata: { requirement_code: data.requirement_code },
  });

  return NextResponse.json({
    id: data.id,
    requirementCode: data.requirement_code,
  });
}
