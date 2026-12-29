import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { hasStaffModuleAccess } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { parseConciergeQuery } from "@/lib/ai/concierge";

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!hasStaffModuleAccess(ctx, ["enquiry_manager", "support_staff"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as {
    enquiryId: string;
    status?: string;
    internalNotes?: string;
    action?: "update" | "post_as_requirement";
  };

  if (!body.enquiryId) {
    return NextResponse.json(
      { error: "enquiryId is required." },
      { status: 400 }
    );
  }

  if (body.action === "post_as_requirement") {
    const { data: enq, error: fetchErr } = await supabase
      .from("enquiries")
      .select("*")
      .eq("id", body.enquiryId)
      .single();

    if (fetchErr || !enq) {
      return NextResponse.json(
        { error: fetchErr?.message || "Enquiry not found." },
        { status: 404 }
      );
    }

    const parsed = parseConciergeQuery(enq.message || "");
    const table =
      parsed.intent === "rent" ? "tenant_requirements" : "buyer_requirements";
    const fallbackBudget = parsed.intent === "rent" ? 25000 : 5000000;
    const budgetMax = parsed.budgetMax || fallbackBudget;
    const category =
      parsed.category === "shop"
        ? "commercial_shop"
        : parsed.category === "office"
          ? "commercial_office"
          : parsed.category === "plot"
            ? "plot"
            : parsed.category === "villa"
              ? "residential_villa"
              : "residential_apartment";

    const isFromRex =
      (enq.message || "").includes("[REX") ||
      (enq.internal_notes || "").includes("REX");

    const { data: createdReq, error: reqErr } = await supabase
      .from(table)
      .insert({
        user_id: enq.user_id || ctx.userId,
        preferred_city: "Ahmedabad",
        preferred_locality: parsed.locality || null,
        budget_max: budgetMax,
        property_category: category,
        bedrooms: parsed.bedrooms ?? null,
        timeline: "immediate",
        additional_notes: `${isFromRex ? "[By REX AI] " : ""}Enquiry ${enq.enquiry_code} | ${enq.visitor_name} (${enq.visitor_phone}) | ${enq.message || ""}`,
        status: "submitted",
      })
      .select("id, requirement_code")
      .single();

    if (reqErr || !createdReq) {
      return NextResponse.json(
        { error: reqErr?.message || "Could not post requirement." },
        { status: 400 }
      );
    }

    await supabase
      .from("enquiries")
      .update({
        status: "qualified",
        internal_notes: `Posted as Requirement (${createdReq.requirement_code})${isFromRex ? " • By REX AI" : ""}`,
        assigned_staff_id: ctx.userId,
      })
      .eq("id", enq.id);

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "enquiry_posted_as_requirement",
      entity_type: "enquiries",
      entity_id: enq.id,
      metadata: {
        requirement_code: createdReq.requirement_code,
        table,
        by_rex_ai: isFromRex,
      },
    });

    return NextResponse.json({
      requirementCode: createdReq.requirement_code,
      table,
    });
  }

  if (!body.status) {
    return NextResponse.json(
      { error: "status is required." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("enquiries")
    .update({
      status: body.status,
      internal_notes: body.internalNotes?.trim() || null,
      assigned_staff_id: ctx.userId,
    })
    .eq("id", body.enquiryId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "enquiry_updated",
    entity_type: "enquiries",
    entity_id: body.enquiryId,
    metadata: { status: body.status },
  });

  return NextResponse.json({ status: body.status });
}
