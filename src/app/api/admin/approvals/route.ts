import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import { calculatePropertyMatchScore } from "@/lib/matching/scoreEngine";
import type { PublicProperty } from "@/types/database";

interface ApprovalActionBody {
  action:
    | "approve"
    | "correction_required"
    | "reject"
    | "signed_doc_url"
    | "delete_photo"
    | "grant_verified"
    | "revoke_verified";
  propertyId?: string;
  submissionId?: string;
  adminNotes?: string;
  storagePath?: string;
  mediaId?: string;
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

  if (body.action === "delete_photo" && body.propertyId && body.mediaId) {
    const { data: mediaRow } = await supabase
      .from("property_media")
      .select("id, storage_path")
      .eq("id", body.mediaId)
      .eq("property_id", body.propertyId)
      .maybeSingle();

    if (!mediaRow) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }

    if (mediaRow.storage_path) {
      await supabase.storage
        .from("property-public-media")
        .remove([mediaRow.storage_path]);
    }

    const { error: delErr } = await supabase
      .from("property_media")
      .delete()
      .eq("id", mediaRow.id)
      .eq("property_id", body.propertyId);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "admin_deleted_flagged_photo",
      entity_type: "property_media",
      entity_id: mediaRow.id,
      metadata: { property_id: body.propertyId },
    });

    return NextResponse.json({ deletedMediaId: mediaRow.id });
  }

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

  if (
    (body.action === "grant_verified" || body.action === "revoke_verified") &&
    body.propertyId
  ) {
    const nextVerified = body.action === "grant_verified";
    const { error: verifyErr } = await supabase
      .from("properties")
      .update({
        is_verified: nextVerified,
        updated_by: ctx.userId,
      })
      .eq("id", body.propertyId);

    if (verifyErr) {
      return NextResponse.json({ error: verifyErr.message }, { status: 400 });
    }

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: nextVerified ? "property_verified_badge_granted" : "property_verified_badge_revoked",
      entity_type: "properties",
      entity_id: body.propertyId,
      metadata: { is_verified: nextVerified },
    });

    return NextResponse.json({ isVerified: nextVerified });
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

  const { data: updatedSub } = await supabase
    .from("property_submissions")
    .update({
      status: nextStatus,
      admin_notes: body.adminNotes?.trim() || null,
      reviewed_by: ctx.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", body.submissionId)
    .select("submitted_by, submission_code")
    .single();

  if (updatedSub?.submitted_by) {
    const reasonText = body.adminNotes?.trim()
      ? ` Reason: ${body.adminNotes.trim()}`
      : "";
    const title =
      body.action === "approve"
        ? `Listing Approved (${updatedSub.submission_code})`
        : body.action === "correction_required"
          ? `Action Needed on Listing (${updatedSub.submission_code})`
          : `Listing Unlisted / Rejected (${updatedSub.submission_code})`;
    const message =
      body.action === "approve"
        ? "Your property listing is now approved and Admin Verified."
        : `Please review your listing and update/replace any flagged photos or details.${reasonText}`;

    await supabase.from("notifications").insert({
      user_id: updatedSub.submitted_by,
      event_type: `listing_${nextStatus}`,
      title,
      message,
      link_url: "/dashboard/properties",
    });
  }

  // Instant "New Match" alert to buyers/tenants whose open requirement scores >= 70
  if (body.action === "approve") {
    try {
      const { data: pubProp } = await supabase
        .from("properties")
        .select(PUBLIC_PROPERTY_SELECT)
        .eq("id", body.propertyId)
        .maybeSingle();

      if (pubProp) {
        const property = pubProp as PublicProperty;
        const reqTable =
          property.intent === "rent"
            ? "tenant_requirements"
            : "buyer_requirements";
        const { data: openReqs } = await supabase
          .from(reqTable)
          .select(
            "user_id, requirement_code, preferred_city, preferred_locality, budget_min, budget_max, property_category, bedrooms, min_area_sqft, furnishing"
          )
          .in("status", ["submitted", "under_review", "matched"])
          .limit(50);

        const notifiedUsers = new Set<string>();
        const matchNotifications: {
          user_id: string;
          event_type: string;
          title: string;
          message: string;
          link_url: string;
        }[] = [];

        for (const req of openReqs ?? []) {
          if (
            !req.user_id ||
            req.user_id === updatedSub?.submitted_by ||
            notifiedUsers.has(req.user_id)
          ) {
            continue;
          }
          const match = calculatePropertyMatchScore(req, property);
          if (match.score >= 70) {
            notifiedUsers.add(req.user_id);
            matchNotifications.push({
              user_id: req.user_id,
              event_type: "new_property_match",
              title: `New Matching Property (${property.public_listing_id})`,
              message: `${property.title} in ${property.locality}, ${property.city} matches your requirement (${req.requirement_code}).`,
              link_url: `/properties/${property.id}`,
            });
          }
        }

        if (matchNotifications.length > 0) {
          await supabase.from("notifications").insert(matchNotifications);
        }
      }
    } catch {
      // Non-blocking: approval still succeeds
    }
  }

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
