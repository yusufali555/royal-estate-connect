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
    city?: string;
    locality: string;
    intent: "sale" | "rent";
    category: string;
    rateSummary: string;
    demandLevel?: "high" | "medium" | "low";
    notes?: string;
  };

  if (!body.locality?.trim() || !body.rateSummary?.trim()) {
    return NextResponse.json(
      { error: "Locality and rate summary are required." },
      { status: 400 }
    );
  }

  const metadata = {
    city: body.city?.trim() || "Ahmedabad",
    locality: body.locality.trim(),
    intent: body.intent === "rent" ? "rent" : "sale",
    category: body.category?.trim() || "Residential",
    rate_summary: body.rateSummary.trim(),
    demand_level: body.demandLevel || "high",
    notes: body.notes?.trim() || "",
  };

  const { data: inserted, error } = await supabase
    .from("audit_logs")
    .insert({
      actor_id: ctx.userId,
      action: "market_rate_note",
      entity_type: "market_intelligence",
      metadata,
    })
    .select("id, created_at, metadata")
    .single();

  if (error || !inserted) {
    return NextResponse.json(
      { error: error?.message || "Failed to save market rate note." },
      { status: 400 }
    );
  }

  return NextResponse.json({ note: inserted });
}
