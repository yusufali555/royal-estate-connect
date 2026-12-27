import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { hasStaffModuleAccess } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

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
    status: string;
    internalNotes?: string;
  };

  if (!body.enquiryId || !body.status) {
    return NextResponse.json(
      { error: "enquiryId and status are required." },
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
