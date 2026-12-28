import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isInternalStaff) {
    return NextResponse.json({ error: "Admin/staff access required." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as {
    customerId: string;
    requirementCode: string;
    refCode: string;
    locality: string;
    city: string;
    priceLabel: string;
    kind: "property" | "builder_project";
    propertyId?: string;
  };

  if (!body.customerId || !body.refCode) {
    return NextResponse.json(
      { error: "Customer ID and reference code are required." },
      { status: 400 }
    );
  }

  const label =
    body.kind === "builder_project"
      ? `Verified Developer Project (${body.refCode})`
      : `Verified Property (${body.refCode})`;

  // Masked notification: never expose builder name, owner name, or exact address
  const linkUrl =
    body.kind === "property" && body.propertyId
      ? `/properties/${body.propertyId}`
      : "/dashboard/site-visits";

  const { error } = await supabase.from("notifications").insert({
    user_id: body.customerId,
    event_type: "admin_match_recommendation",
    title: `Match for ${body.requirementCode}: ${body.locality}, ${body.city}`,
    message: `${label} • ${body.priceLabel}. Book your priority site visit through REX to inspect.`,
    link_url: linkUrl,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "admin_pushed_masked_match",
    entity_type: "notifications",
    entity_id: body.customerId,
    metadata: {
      requirement_code: body.requirementCode,
      ref_code: body.refCode,
      kind: body.kind,
    },
  });

  return NextResponse.json({ ok: true });
}
