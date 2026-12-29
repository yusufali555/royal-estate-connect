import { NextResponse } from "next/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const admin = tryCreateAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Admin client not configured." },
      { status: 503 }
    );
  }

  const thirtyDaysAgoIso = new Date(Date.now() - THIRTY_DAYS_MS).toISOString();

  const { data: staleProps, error } = await admin
    .from("properties")
    .select("id, public_listing_id, title, locality, created_by, published_at")
    .eq("status", "published")
    .is("deleted_at", null)
    .lte("published_at", thirtyDaysAgoIso)
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  let notified = 0;

  for (const prop of staleProps ?? []) {
    if (!prop.created_by) continue;

    const notifTitle = `30-Day Review: ${prop.public_listing_id}`;
    const { data: existing } = await admin
      .from("notifications")
      .select("id")
      .eq("user_id", prop.created_by)
      .eq("title", notifTitle)
      .gte("created_at", thirtyDaysAgoIso)
      .limit(1)
      .maybeSingle();

    if (existing?.id) continue;

    const { error: insErr } = await admin.from("notifications").insert({
      user_id: prop.created_by,
      title: notifTitle,
      body: `Your listing "${prop.title}" (${prop.locality}) has been live for 30 days. Is it still available? Refresh it to appear on top again, or mark it Sold/Rented.`,
      link: "/dashboard/properties",
      is_read: false,
    });

    if (!insErr) {
      notified += 1;
    }
  }

  return NextResponse.json({
    checked: (staleProps ?? []).length,
    notified,
  });
}
