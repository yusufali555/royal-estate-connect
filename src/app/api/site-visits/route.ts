import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as {
    propertyId?: string;
    publicListingCode?: string;
    enquiryId?: string;
    scheduledFor: string;
    notes?: string;
  };

  if (!body.scheduledFor) {
    return NextResponse.json(
      { error: "Please select a date and time for the site visit." },
      { status: 400 }
    );
  }

  let resolvedPropertyId = body.propertyId || null;

  if (!resolvedPropertyId && body.publicListingCode?.trim()) {
    const { data: prop } = await supabase
      .from("properties")
      .select("id")
      .ilike("public_listing_id", body.publicListingCode.trim())
      .eq("status", "published")
      .maybeSingle();
    resolvedPropertyId = prop?.id ?? null;
  }

  if (!resolvedPropertyId && body.publicListingCode?.trim()) {
    return NextResponse.json(
      { error: `No published property found with ID "${body.publicListingCode.trim()}".` },
      { status: 404 }
    );
  }

  const status = ctx.isInternalStaff ? "scheduled" : "requested";

  const { data: visit, error } = await supabase
    .from("site_visits")
    .insert({
      property_id: resolvedPropertyId,
      requested_by: ctx.userId,
      coordinated_by: ctx.isInternalStaff ? ctx.userId : null,
      scheduled_for: new Date(body.scheduledFor).toISOString(),
      status,
      notes: body.notes?.trim() || null,
    })
    .select("id, status, scheduled_for")
    .single();

  if (error || !visit) {
    return NextResponse.json(
      { error: error?.message || "Failed to schedule site visit." },
      { status: 400 }
    );
  }

  if (ctx.isInternalStaff && body.enquiryId) {
    await supabase
      .from("enquiries")
      .update({
        status: "site_visit_scheduled",
        assigned_staff_id: ctx.userId,
      })
      .eq("id", body.enquiryId);
  }

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "site_visit_logged",
    entity_type: "site_visits",
    entity_id: visit.id,
    metadata: {
      property_id: resolvedPropertyId,
      enquiry_id: body.enquiryId || null,
      status,
    },
  });

  return NextResponse.json({ visit });
}
