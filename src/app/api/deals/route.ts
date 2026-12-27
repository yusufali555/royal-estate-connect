import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface CreateDealBody {
  title: string;
  dealType: "inventory_share" | "requirement_share" | "collaboration";
  city: string;
  locality?: string;
  estimatedDealValue?: number | null;
  proposedBrokerageNotes?: string;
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

  const body = (await request.json()) as CreateDealBody;
  if (!body.title || body.title.trim().length < 5 || !body.city?.trim()) {
    return NextResponse.json(
      { error: "Deal title (min 5 chars) and city are required." },
      { status: 400 }
    );
  }

  const { data: deal, error } = await supabase
    .from("partnership_deals")
    .insert({
      title: body.title.trim(),
      deal_type: body.dealType || "collaboration",
      city: body.city.trim(),
      locality: body.locality?.trim() || null,
      estimated_deal_value: body.estimatedDealValue ?? null,
      proposed_brokerage_notes: body.proposedBrokerageNotes?.trim() || null,
      status: "submitted",
      created_by: user.id,
    })
    .select("id, deal_code")
    .single();

  if (error || !deal) {
    return NextResponse.json(
      { error: error?.message || "Failed to create partnership deal." },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "partnership_deal_submitted",
    entity_type: "partnership_deals",
    entity_id: deal.id,
    metadata: { deal_code: deal.deal_code },
  });

  return NextResponse.json({ id: deal.id, dealCode: deal.deal_code });
}
