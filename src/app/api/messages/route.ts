import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { detectContactLeakage } from "@/lib/privacy/leakageCheck";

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

  const body = (await request.json()) as {
    threadType: "enquiry" | "deal" | "support";
    threadRefId: string;
    messageBody: string;
  };

  if (!body.threadRefId?.trim() || !body.messageBody?.trim()) {
    return NextResponse.json(
      { error: "Reference ID and message body are required." },
      { status: 400 }
    );
  }

  const leakageFlags = detectContactLeakage({ body: body.messageBody });
  const isFlagged = leakageFlags.length > 0;

  const { data, error } = await supabase
    .from("internal_messages")
    .insert({
      thread_type: body.threadType || "support",
      thread_ref_id: body.threadRefId.trim(),
      sender_id: user.id,
      body: body.messageBody.trim(),
      leakage_flags: leakageFlags,
      is_flagged: isFlagged,
      is_internal_note: false,
    })
    .select("id, is_flagged")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to send message." },
      { status: 400 }
    );
  }

  return NextResponse.json({ id: data.id, isFlagged: data.is_flagged });
}
