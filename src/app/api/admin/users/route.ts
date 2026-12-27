import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

interface RemoveUserBody {
  userId: string;
  scope: "member" | "broker" | "owner" | "channel_partner";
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

  const body = (await request.json()) as RemoveUserBody;
  if (!body.userId || !body.scope) {
    return NextResponse.json(
      { error: "userId and scope are required." },
      { status: 400 }
    );
  }

  if (body.userId === ctx.userId && (body.scope === "member" || body.scope === "owner")) {
    return NextResponse.json(
      { error: "You cannot remove your own active Admin account." },
      { status: 400 }
    );
  }

  if (body.scope === "broker") {
    const { error } = await supabase
      .from("brokers")
      .delete()
      .eq("user_id", body.userId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase
      .from("user_roles")
      .update({ status: "rejected", approved_by: ctx.userId })
      .eq("user_id", body.userId)
      .eq("role", "broker");
  } else if (body.scope === "channel_partner") {
    const { error } = await supabase
      .from("channel_partners")
      .delete()
      .eq("user_id", body.userId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase
      .from("user_roles")
      .update({ status: "rejected", approved_by: ctx.userId })
      .eq("user_id", body.userId)
      .eq("role", "channel_partner");
  } else {
    // member or owner: soft-delete profile & suspend roles
    const { error } = await supabase
      .from("profiles")
      .update({
        is_active: false,
        deleted_at: new Date().toISOString(),
        updated_by: ctx.userId,
      })
      .eq("id", body.userId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase
      .from("user_roles")
      .update({ status: "suspended", approved_by: ctx.userId })
      .eq("user_id", body.userId);

    await Promise.all([
      supabase.from("brokers").delete().eq("user_id", body.userId),
      supabase.from("channel_partners").delete().eq("user_id", body.userId),
    ]);
  }

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: `${body.scope}_removed`,
    entity_type: "profiles",
    entity_id: body.userId,
    metadata: { scope: body.scope },
  });

  return NextResponse.json({ removed: true, scope: body.scope });
}
