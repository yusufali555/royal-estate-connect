import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in to like properties." }, { status: 401 });
  }

  const body = (await request.json()) as {
    propertyId: string;
    requirementCode?: string;
  };

  if (!body.propertyId) {
    return NextResponse.json({ error: "propertyId is required." }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("saved_properties")
    .select("id")
    .eq("user_id", user.id)
    .eq("property_id", body.propertyId)
    .maybeSingle();

  if (existing) {
    await supabase.from("saved_properties").delete().eq("id", existing.id);
    return NextResponse.json({ liked: false });
  }

  const { error } = await supabase.from("saved_properties").insert({
    user_id: user.id,
    property_id: body.propertyId,
    requirement_code: body.requirementCode || null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ liked: true });
}
