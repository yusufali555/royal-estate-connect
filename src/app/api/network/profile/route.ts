import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface NetworkProfileBody {
  profileType: "broker" | "channel_partner" | "builder";
  organizationName: string;
  reraNumber?: string;
  cities?: string;
  experienceYears?: number | null;
  websiteUrl?: string;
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

  const body = (await request.json()) as NetworkProfileBody;
  if (!body.organizationName?.trim()) {
    return NextResponse.json(
      { error: "Firm, agency, or company name is required." },
      { status: 400 }
    );
  }

  const citiesArray = (body.cities || "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  if (body.profileType === "broker") {
    const { error } = await supabase.from("brokers").upsert(
      {
        user_id: user.id,
        firm_name: body.organizationName.trim(),
        rera_registration_no: body.reraNumber?.trim() || null,
        operating_cities: citiesArray,
        experience_years: body.experienceYears ?? null,
        verification_status: "submitted",
      },
      { onConflict: "user_id" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (body.profileType === "channel_partner") {
    const { error } = await supabase.from("channel_partners").upsert(
      {
        user_id: user.id,
        agency_name: body.organizationName.trim(),
        rera_registration_no: body.reraNumber?.trim() || null,
        operating_cities: citiesArray,
        verification_status: "submitted",
      },
      { onConflict: "user_id" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else {
    const { error } = await supabase.from("builders").upsert(
      {
        user_id: user.id,
        company_name: body.organizationName.trim(),
        rera_developer_id: body.reraNumber?.trim() || null,
        headquarters_city: citiesArray[0] || null,
        website_url: body.websiteUrl?.trim() || null,
        verification_status: "submitted",
      },
      { onConflict: "user_id" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: `${body.profileType}_profile_submitted`,
    entity_type: body.profileType,
    entity_id: user.id,
    metadata: { organization: body.organizationName.trim() },
  });

  return NextResponse.json({ status: "submitted" });
}
