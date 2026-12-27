import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isInternalStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [
    enqCountRes,
    buyerReqRes,
    tenantReqRes,
    likesRes,
    approvalsRes,
    dealsRes,
    verificationRes,
    usersRes,
    latestEnqRes,
    latestLikeRes,
    latestFlaggedRes,
  ] = await Promise.all([
    supabase
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    supabase
      .from("buyer_requirements")
      .select("id", { count: "exact", head: true })
      .eq("status", "submitted"),
    supabase
      .from("tenant_requirements")
      .select("id", { count: "exact", head: true })
      .eq("status", "submitted"),
    supabase
      .from("saved_properties")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since24h),
    supabase
      .from("property_submissions")
      .select("id", { count: "exact", head: true })
      .in("status", ["submitted", "under_review"]),
    supabase
      .from("partnership_deals")
      .select("id", { count: "exact", head: true })
      .eq("status", "submitted"),
    supabase
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("created_at", since24h),
    supabase
      .from("enquiries")
      .select("id, enquiry_code, visitor_name, created_at")
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("saved_properties")
      .select("id, created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("property_submissions")
      .select("id, submission_code, created_at")
      .in("status", ["submitted", "under_review"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const counts = {
    enquiries: enqCountRes.count ?? 0,
    matching:
      (buyerReqRes.count ?? 0) +
      (tenantReqRes.count ?? 0) +
      (likesRes.count ?? 0),
    approvals: approvalsRes.count ?? 0,
    deals: dealsRes.count ?? 0,
    verification: verificationRes.count ?? 0,
    users: usersRes.count ?? 0,
  };

  return NextResponse.json({
    counts,
    latest: {
      enquiry: latestEnqRes.data ?? null,
      like: latestLikeRes.data ?? null,
      flaggedSubmission: latestFlaggedRes.data ?? null,
    },
  });
}
