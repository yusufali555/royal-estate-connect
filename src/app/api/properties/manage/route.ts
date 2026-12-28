import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { LeakageFlag } from "@/lib/privacy/leakageCheck";

interface ManagePropertyBody {
  propertyId: string;
  action:
    | "update_price"
    | "pause"
    | "resume"
    | "mark_sold"
    | "mark_rented"
    | "delete_photo"
    | "add_photo"
    | "resubmit";
  askingPrice?: number;
  mediaId?: string;
  storagePath?: string;
  publicUrl?: string;
  photoFlags?: LeakageFlag[];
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

  const body = (await request.json()) as ManagePropertyBody;
  if (!body.propertyId || !body.action) {
    return NextResponse.json(
      { error: "propertyId and action are required." },
      { status: 400 }
    );
  }

  const { data: prop } = await supabase
    .from("properties")
    .select("id, created_by, status, intent")
    .eq("id", body.propertyId)
    .maybeSingle();

  if (!prop || prop.created_by !== user.id) {
    return NextResponse.json(
      { error: "Property not found or access denied." },
      { status: 403 }
    );
  }

  if (body.action === "delete_photo") {
    if (!body.mediaId) {
      return NextResponse.json({ error: "mediaId is required." }, { status: 400 });
    }

    const { data: mediaRow } = await supabase
      .from("property_media")
      .select("id, storage_path")
      .eq("id", body.mediaId)
      .eq("property_id", prop.id)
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
      .eq("property_id", prop.id);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }

    await supabase.from("audit_logs").insert({
      actor_id: user.id,
      action: "property_photo_deleted",
      entity_type: "property_media",
      entity_id: mediaRow.id,
      metadata: { property_id: prop.id },
    });

    return NextResponse.json({ deletedMediaId: mediaRow.id });
  }

  if (body.action === "add_photo") {
    if (!body.storagePath || !body.publicUrl) {
      return NextResponse.json(
        { error: "storagePath and publicUrl are required." },
        { status: 400 }
      );
    }

    const { count } = await supabase
      .from("property_media")
      .select("id", { count: "exact", head: true })
      .eq("property_id", prop.id);

    const hasPhotoFlags = Array.isArray(body.photoFlags) && body.photoFlags.length > 0;
    const isApprovedPhoto = prop.status === "published" && !hasPhotoFlags;

    const { data: insertedMedia, error: insErr } = await supabase
      .from("property_media")
      .insert({
        property_id: prop.id,
        media_type: "photo",
        storage_path: body.storagePath,
        public_url: body.publicUrl,
        is_watermarked: true,
        sort_order: count ?? 0,
        is_approved: isApprovedPhoto,
        uploaded_by: user.id,
      })
      .select("id")
      .single();

    if (insErr || !insertedMedia) {
      return NextResponse.json(
        { error: insErr?.message || "Failed to save photo." },
        { status: 400 }
      );
    }

    if (hasPhotoFlags) {
      const { data: subRow } = await supabase
        .from("property_submissions")
        .select("leakage_flags")
        .eq("property_id", prop.id)
        .maybeSingle();

      const prevFlags = Array.isArray(subRow?.leakage_flags)
        ? (subRow.leakage_flags as LeakageFlag[])
        : [];

      await supabase
        .from("properties")
        .update({ status: "submitted", updated_by: user.id })
        .eq("id", prop.id);

      await supabase
        .from("property_submissions")
        .update({
          status: "submitted",
          leakage_flags: [...prevFlags, ...(body.photoFlags ?? [])],
        })
        .eq("property_id", prop.id);
    }

    await supabase.from("audit_logs").insert({
      actor_id: user.id,
      action: "property_photo_added",
      entity_type: "property_media",
      entity_id: insertedMedia.id,
      metadata: {
        property_id: prop.id,
        flagged: hasPhotoFlags,
      },
    });

    return NextResponse.json({
      mediaId: insertedMedia.id,
      flagged: hasPhotoFlags,
    });
  }

  if (body.action === "resubmit") {
    if (prop.status !== "correction_required" && prop.status !== "rejected") {
      return NextResponse.json(
        { error: "Only listings needing correction or rejected can be resubmitted." },
        { status: 400 }
      );
    }

    await supabase
      .from("properties")
      .update({ status: "submitted", updated_by: user.id })
      .eq("id", prop.id);

    await supabase
      .from("property_submissions")
      .update({
        status: "submitted",
        admin_notes: "Resubmitted by lister after correction — please re-check.",
      })
      .eq("property_id", prop.id);

    await supabase.from("audit_logs").insert({
      actor_id: user.id,
      action: "property_resubmitted",
      entity_type: "properties",
      entity_id: prop.id,
      metadata: {},
    });

    return NextResponse.json({ status: "submitted" });
  }

  if (body.action === "update_price") {
    const nextPrice = Number(body.askingPrice);
    if (!nextPrice || nextPrice < 1000) {
      return NextResponse.json(
        { error: "Asking price must be at least ₹1,000." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("properties")
      .update({ asking_price: nextPrice, updated_by: user.id })
      .eq("id", prop.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase.from("audit_logs").insert({
      actor_id: user.id,
      action: "property_price_updated",
      entity_type: "properties",
      entity_id: prop.id,
      metadata: { asking_price: nextPrice },
    });

    return NextResponse.json({ askingPrice: nextPrice });
  }

  const nextStatus =
    body.action === "pause"
      ? "paused"
      : body.action === "resume"
        ? "published"
        : body.action === "mark_sold"
          ? "sold"
          : "rented";

  if (body.action === "resume" && prop.status !== "paused") {
    return NextResponse.json(
      { error: "Only paused listings can be resumed directly." },
      { status: 400 }
    );
  }

  const { error: propErr } = await supabase
    .from("properties")
    .update({ status: nextStatus, updated_by: user.id })
    .eq("id", prop.id);

  if (propErr) return NextResponse.json({ error: propErr.message }, { status: 400 });

  await supabase
    .from("property_submissions")
    .update({ status: nextStatus })
    .eq("property_id", prop.id);

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: `property_${nextStatus}_by_lister`,
    entity_type: "properties",
    entity_id: prop.id,
    metadata: { status: nextStatus },
  });

  return NextResponse.json({ status: nextStatus });
}
