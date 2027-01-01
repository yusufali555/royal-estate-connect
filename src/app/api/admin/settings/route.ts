import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { brandConfig } from "@/config/brand";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

interface ContactSettingsBody {
  email: string;
  phone: string;
}

export async function GET() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isInternalStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({
      email: brandConfig.supportEmail,
      phone: brandConfig.supportPhone,
    });
  }

  const { data } = await supabase
    .from("platform_settings")
    .select("value")
    .eq("key", "contact_details")
    .maybeSingle();

  const val = (data?.value as { email?: string; phone?: string } | null) ?? null;

  return NextResponse.json({
    email: val?.email || brandConfig.supportEmail,
    phone: val?.phone || brandConfig.supportPhone,
  });
}

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isAdmin) {
    return NextResponse.json(
      { error: "Super Admin permissions required." },
      { status: 403 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as Partial<ContactSettingsBody>;
  const email = (body.email ?? "").trim();
  const phone = (body.phone ?? "").trim();

  if (!email || !phone) {
    return NextResponse.json(
      { error: "Support email and mobile number are required." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("platform_settings").upsert(
    {
      key: "contact_details",
      value: { email, phone },
      description: "Editable official support email and mobile number",
      is_public: true,
      updated_by: ctx.userId,
    },
    { onConflict: "key" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "contact_details_updated",
    entity_type: "platform_settings",
    entity_id: "contact_details",
    metadata: { email, phone },
  });

  revalidatePath("/contact");

  return NextResponse.json({ saved: true, email, phone });
}
