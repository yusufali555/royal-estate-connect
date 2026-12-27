import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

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

  const body = (await request.json()) as {
    action: "update_role_status" | "assign_staff_role";
    roleId?: string;
    userId?: string;
    status?: "approved" | "rejected" | "suspended";
    staffRole?: string;
  };

  if (body.action === "update_role_status" && body.roleId && body.status) {
    const { data: updated, error } = await supabase
      .from("user_roles")
      .update({
        status: body.status,
        approved_by: ctx.userId,
        approved_at: body.status === "approved" ? new Date().toISOString() : null,
      })
      .eq("id", body.roleId)
      .select("user_id, role")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    if (updated) {
      await supabase.from("notifications").insert({
        user_id: updated.user_id,
        event_type: "role_status_updated",
        title: "Account Role Status Updated",
        message: `Your ${updated.role.replace("_", " ")} role is now ${body.status}.`,
        link_url: "/dashboard",
      });
    }

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: `role_${body.status}`,
      entity_type: "user_roles",
      entity_id: body.roleId,
      metadata: { status: body.status },
    });

    return NextResponse.json({ status: body.status });
  }

  if (body.action === "assign_staff_role" && body.userId && body.staffRole) {
    const { error } = await supabase.from("staff_permissions").upsert(
      {
        user_id: body.userId,
        staff_role: body.staffRole,
        assigned_by: ctx.userId,
        is_active: true,
      },
      { onConflict: "user_id,staff_role" }
    );

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "staff_permission_assigned",
      entity_type: "staff_permissions",
      entity_id: body.userId,
      metadata: { staff_role: body.staffRole },
    });

    return NextResponse.json({ assigned: body.staffRole });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
