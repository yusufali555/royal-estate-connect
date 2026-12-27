import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import {
  calculatePropertyMatchScore,
  type MatchableRequirement,
} from "@/lib/matching/scoreEngine";
import type { PublicProperty } from "@/types/database";

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isInternalStaff) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as {
    requirementType: "buyer" | "tenant";
    requirementId: string;
  };

  const table =
    body.requirementType === "tenant" ? "tenant_requirements" : "buyer_requirements";
  const expectedIntent = body.requirementType === "tenant" ? "rent" : "sale";

  const { data: reqRow } = await supabase
    .from(table)
    .select("*")
    .eq("id", body.requirementId)
    .maybeSingle();

  if (!reqRow) {
    return NextResponse.json({ error: "Requirement not found." }, { status: 404 });
  }

  const { data: propsData } = await supabase
    .from("properties")
    .select(PUBLIC_PROPERTY_SELECT)
    .eq("status", "published")
    .eq("intent", expectedIntent)
    .is("deleted_at", null)
    .limit(100);

  const properties = (propsData ?? []) as PublicProperty[];
  const scored = properties
    .map((p) => calculatePropertyMatchScore(reqRow as MatchableRequirement, p))
    .filter((m) => m.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  if (scored.length > 0) {
    await supabase.from("requirement_matches").upsert(
      scored.map((m) => ({
        requirement_type: body.requirementType,
        requirement_id: body.requirementId,
        property_id: m.propertyId,
        match_score: m.score,
        score_breakdown: m.breakdown,
        status: "suggested",
        matched_by: ctx.userId,
      })),
      { onConflict: "requirement_type,requirement_id,property_id" }
    );
  }

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "requirement_matching_executed",
    entity_type: table,
    entity_id: body.requirementId,
    metadata: { matches_found: scored.length },
  });

  return NextResponse.json({ matches: scored });
}
