import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rateLimit";

interface EnquiryBody {
  propertyId: string;
  visitorName: string;
  visitorPhone: string;
  visitorEmail?: string;
  budget?: string;
  message?: string;
  preferredContactTime?: string;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`enquiry:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries submitted. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: EnquiryBody;
  try {
    body = (await request.json()) as EnquiryBody;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (
    !body.propertyId ||
    !body.visitorName ||
    body.visitorName.trim().length < 2 ||
    !body.visitorPhone ||
    body.visitorPhone.trim().length < 6
  ) {
    return NextResponse.json(
      { error: "Visitor name and valid phone number are required." },
      { status: 400 }
    );
  }

  const { data: prop } = await supabase
    .from("properties")
    .select("id")
    .eq("id", body.propertyId)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!prop) {
    return NextResponse.json(
      { error: "Property not found or unavailable." },
      { status: 404 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: enquiry, error } = await supabase
    .from("enquiries")
    .insert({
      property_id: prop.id,
      visitor_user_id: user?.id ?? null,
      visitor_name: body.visitorName.trim(),
      visitor_phone: body.visitorPhone.trim(),
      visitor_email: body.visitorEmail?.trim() || null,
      budget: body.budget?.trim() || null,
      message: body.message?.trim() || null,
      preferred_contact_time: body.preferredContactTime?.trim() || null,
      status: "new",
    })
    .select("enquiry_code")
    .single();

  if (error || !enquiry) {
    return NextResponse.json(
      { error: error?.message || "Failed to submit enquiry." },
      { status: 400 }
    );
  }

  return NextResponse.json({ enquiryCode: enquiry.enquiry_code });
}
