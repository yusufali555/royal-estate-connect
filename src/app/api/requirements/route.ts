import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import { sanitizePublicField } from "@/lib/privacy/leakageCheck";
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
  const ip = getClientIp(request);
  const rate = checkRateLimit(`req:${ip}`, 10, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requirement submissions. Please wait a few minutes." },
      { status: 429 }
    );
  }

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

  const cleanCity = sanitizePublicField("preferred_city", body.preferredCity, "Ahmedabad");
  const cleanLocality = sanitizePublicField(
    "preferred_locality",
    body.preferredLocality,
    ""
  );
  const cleanTimeline = sanitizePublicField("timeline", body.timeline, "");
  const cleanNotes = sanitizePublicField("additional_notes", body.additionalNotes, "");

  const { data, error } = await supabase
    .from(table)
    .insert({
      user_id: user.id,
      preferred_city: cleanCity.value,
      preferred_locality: cleanLocality.value || null,
      budget_min: body.budgetMin ?? null,
      budget_max: body.budgetMax,
      property_category: body.propertyCategory || "residential_apartment",
      bedrooms: body.bedrooms ?? null,
      min_area_sqft: body.minAreaSqft ?? null,
      furnishing: body.furnishing || null,
      timeline: cleanTimeline.value || null,
      additional_notes: cleanNotes.value || null,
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

  // Notify approved brokers in-app so they can submit matching properties without scrolling
  const adminClient = tryCreateAdminClient();
  if (adminClient) {
    try {
      const { data: brokerRoles } = await adminClient
        .from("user_roles")
        .select("user_id")
        .eq("role", "broker")
        .eq("status", "approved")
        .neq("user_id", user.id)
        .limit(25);

      const brokerIds = (brokerRoles ?? []).map((r) => r.user_id).filter(Boolean);
      if (brokerIds.length > 0) {
        const area = body.preferredLocality?.trim()
          ? `${body.preferredLocality.trim()}, ${body.preferredCity.trim()}`
          : body.preferredCity.trim();
        await adminClient.from("notifications").insert(
          brokerIds.map((uid) => ({
            user_id: uid,
            event_type: "new_requirement",
            title: `New ${body.requirementType === "tenant" ? "Tenant" : "Buyer"} Requirement (${data.requirement_code})`,
            message: `Looking in ${area} • Max budget ₹${Number(body.budgetMax).toLocaleString("en-IN")}. Have a matching property? Submit it now.`,
            link_url: "/dashboard/properties/submit",
          }))
        );
      }
    } catch {
      // Non-blocking: requirement submission still succeeds
    }
  }

  return NextResponse.json({
    id: data.id,
    requirementCode: data.requirement_code,
    matchesCount: matches.length,
  });
}
