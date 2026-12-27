import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  calculateBrokerageSplits,
  type BrokerageParticipantInput,
  type BrokerageSplitMode,
} from "@/lib/brokerage/calculator";

interface BrokerageActionBody {
  action: "create_agreement" | "record_payment" | "update_deal_status";
  dealId?: string;
  dealStatus?: string;
  agreementId?: string;
  allocationId?: string;
  mode?: BrokerageSplitMode;
  totalAgreedBrokerage?: number;
  customParticipants?: BrokerageParticipantInput[];
  termsSummary?: string;
  amount?: number;
  paymentDirection?: "received_by_platform" | "settled_to_partner";
  referenceNo?: string;
  notes?: string;
}

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isInternalStaff) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as BrokerageActionBody;

  if (body.action === "update_deal_status" && body.dealId && body.dealStatus) {
    const { error } = await supabase
      .from("partnership_deals")
      .update({ status: body.dealStatus })
      .eq("id", body.dealId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "deal_status_updated",
      entity_type: "partnership_deals",
      entity_id: body.dealId,
      metadata: { status: body.dealStatus },
    });

    return NextResponse.json({ status: body.dealStatus });
  }

  if (body.action === "create_agreement") {
    if (!body.dealId || !body.mode || !body.totalAgreedBrokerage) {
      return NextResponse.json(
        { error: "dealId, mode, and totalAgreedBrokerage are required." },
        { status: 400 }
      );
    }

    let allocations;
    try {
      allocations = calculateBrokerageSplits(
        body.mode,
        Number(body.totalAgreedBrokerage),
        body.customParticipants
      );
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid brokerage split." },
        { status: 400 }
      );
    }

    const { data: agreement, error: agrErr } = await supabase
      .from("brokerage_agreements")
      .insert({
        deal_id: body.dealId,
        agreement_type: body.mode,
        total_agreed_brokerage: Number(body.totalAgreedBrokerage),
        status: "pending_signatures",
        terms_summary: body.termsSummary?.trim() || null,
        created_by: ctx.userId,
      })
      .select("id, agreement_code")
      .single();

    if (agrErr || !agreement) {
      return NextResponse.json(
        { error: agrErr?.message || "Failed to create brokerage agreement." },
        { status: 400 }
      );
    }

    const { error: allocErr } = await supabase.from("brokerage_allocations").insert(
      allocations.map((a) => ({
        agreement_id: agreement.id,
        participant_label: a.label,
        user_id: a.userId,
        is_platform: a.isPlatform,
        share_percentage: a.sharePercentage,
        allocated_amount: a.allocatedAmount,
        settled_amount: 0,
        settlement_status: "pending",
      }))
    );

    if (allocErr) {
      return NextResponse.json({ error: allocErr.message }, { status: 400 });
    }

    await supabase
      .from("partnership_deals")
      .update({ status: "agreement_pending" })
      .eq("id", body.dealId);

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "brokerage_agreement_created",
      entity_type: "brokerage_agreements",
      entity_id: agreement.id,
      metadata: {
        agreement_code: agreement.agreement_code,
        deal_id: body.dealId,
        mode: body.mode,
        total_agreed_brokerage: body.totalAgreedBrokerage,
        allocations,
      },
    });

    return NextResponse.json({
      agreementCode: agreement.agreement_code,
      allocations,
    });
  }

  if (body.action === "record_payment") {
    if (!body.agreementId || !body.amount || body.amount <= 0) {
      return NextResponse.json(
        { error: "agreementId and positive amount are required." },
        { status: 400 }
      );
    }

    const { error: txErr } = await supabase.from("brokerage_transactions").insert({
      agreement_id: body.agreementId,
      allocation_id: body.allocationId || null,
      amount: Number(body.amount),
      payment_direction: body.paymentDirection || "received_by_platform",
      reference_no: body.referenceNo?.trim() || null,
      notes: body.notes?.trim() || null,
      recorded_by: ctx.userId,
    });

    if (txErr) return NextResponse.json({ error: txErr.message }, { status: 400 });

    if (body.allocationId) {
      const { data: alloc } = await supabase
        .from("brokerage_allocations")
        .select("allocated_amount, settled_amount")
        .eq("id", body.allocationId)
        .maybeSingle();

      if (alloc) {
        const nextSettled = Number(alloc.settled_amount) + Number(body.amount);
        const nextStatus =
          nextSettled >= Number(alloc.allocated_amount) ? "settled" : "partial";
        await supabase
          .from("brokerage_allocations")
          .update({
            settled_amount: nextSettled,
            settlement_status: nextStatus,
          })
          .eq("id", body.allocationId);
      }
    }

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "brokerage_payment_recorded",
      entity_type: "brokerage_agreements",
      entity_id: body.agreementId,
      metadata: {
        amount: body.amount,
        payment_direction: body.paymentDirection || "received_by_platform",
        reference_no: body.referenceNo || null,
      },
    });

    return NextResponse.json({ recorded: true });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
