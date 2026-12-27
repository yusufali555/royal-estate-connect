import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

interface ApprovalActionBody {
  action: "approve" | "correction_required" | "reject" | "signed_doc_url";
  propertyId?: string;
  submissionId?: string;
  adminNotes?: string;
  storagePath?: string;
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

  const body = (await request.json()) as ApprovalActionBody;

  if (body.action === "signed_doc_url" && body.storagePath) {
    const { data, error } = await supabase.storage
      .from("property-private-docs")
      .createSignedUrl(body.storagePath, 120);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: error?.message || "Could not generate signed URL." },
        { status: 400 }
      );
    }

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "private_document_viewed",
      entity_type: "property_documents",
      entity_id: body.propertyId || body.storagePath,
      metadata: { storage_path: body.storagePath },
    });

    return NextResponse.json({ signedUrl: data.signedUrl });
  }

  if (!body.propertyId || !body.submissionId) {
    return NextResponse.json(
      { error: "propertyId and submissionId are required." },
      { status: 400 }
    );
  }

  const nextStatus =
    body.action === "approve"
      ? "published"
      : body.action === "correction_required"
        ? "correction_required"
        : "rejected";

  const { error: propErr } = await supabase
    .from("properties")
    .update({
      status: nextStatus,
      is_verified: body.action === "approve",
      published_at: body.action === "approve" ? new Date().toISOString() : null,
      updated_by: ctx.userId,
    })
    .eq("id", body.propertyId);

  if (propErr) {
    return NextResponse.json({ error: propErr.message }, { status: 400 });
  }

  if (body.action === "approve") {
    await supabase
      .from("property_media")
      .update({ is_approved: true })
      .eq("property_id", body.propertyId);
  }

  await supabase
    .from("property_submissions")
    .update({
      status: nextStatus,
      admin_notes: body.adminNotes?.trim() || null,
      reviewed_by: ctx.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", body.submissionId);

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: `property_${nextStatus}`,
    entity_type: "properties",
    entity_id: body.propertyId,
    metadata: {
      submission_id: body.submissionId,
      admin_notes: body.adminNotes || null,
    },
  });

  return NextResponse.json({ status: nextStatus });
}
