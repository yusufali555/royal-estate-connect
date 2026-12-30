import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StaffRoleType } from "@/types/database";

const VALID_STAFF_ROLES: StaffRoleType[] = [
  "super_admin",
  "property_verification_staff",
  "enquiry_manager",
  "deal_manager",
  "channel_partner_manager",
  "finance_manager",
  "support_staff",
];

interface CreateStaffBody {
  fullName: string;
  email: string;
  password: string;
  staffRole: StaffRoleType;
}

interface UpdateStaffBody {
  userId: string;
  isActive?: boolean;
  action?: "revoke_admin";
}

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isAdmin) {
    return NextResponse.json(
      { error: "Super Admin permissions required." },
      { status: 403 }
    );
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Server-side SUPABASE_SERVICE_ROLE_KEY is not configured. Add it in environment variables to create staff accounts.",
      },
      { status: 503 }
    );
  }

  const body = (await request.json()) as Partial<CreateStaffBody>;
  const fullName = (body.fullName ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const staffRole = body.staffRole;

  if (!fullName || !email || !password || !staffRole) {
    return NextResponse.json(
      { error: "Full name, email, password, and staff role are required." },
      { status: 400 }
    );
  }

  if (!VALID_STAFF_ROLES.includes(staffRole)) {
    return NextResponse.json({ error: "Invalid staff role." }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const { data: created, error: createErr } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        internal_staff: true,
      },
    });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message || "Unable to create staff auth user." },
      { status: 400 }
    );
  }

  const newUserId = created.user.id;
  const nowIso = new Date().toISOString();
  const primaryRole = staffRole === "super_admin" ? "admin" : "staff";

  const { error: profileErr } = await adminClient.from("profiles").upsert({
    id: newUserId,
    full_name: fullName,
    email,
    phone: null,
    verification_status: "verified",
    is_active: true,
  });

  if (profileErr) {
    await adminClient.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: profileErr.message }, { status: 400 });
  }

  // Remove the default "buyer" role inserted by the on_auth_user_created trigger
  // so internal staff/admin accounts never carry customer roles.
  await adminClient
    .from("user_roles")
    .delete()
    .eq("user_id", newUserId)
    .neq("role", primaryRole);

  const { error: roleErr } = await adminClient.from("user_roles").insert({
    user_id: newUserId,
    role: primaryRole,
    status: "approved",
    approved_by: ctx.userId,
    approved_at: nowIso,
    notes: "Created as dedicated internal staff/admin account",
  });

  if (roleErr) {
    await adminClient.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: roleErr.message }, { status: 400 });
  }

  const { error: permErr } = await adminClient
    .from("staff_permissions")
    .insert({
      user_id: newUserId,
      staff_role: staffRole,
      is_active: true,
      assigned_by: ctx.userId,
    });

  if (permErr) {
    await adminClient.auth.admin.deleteUser(newUserId);
    return NextResponse.json({ error: permErr.message }, { status: 400 });
  }

  await adminClient.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "staff_account_created",
    entity_type: "profiles",
    entity_id: newUserId,
    metadata: { email, staff_role: staffRole },
  });

  return NextResponse.json({
    created: true,
    userId: newUserId,
    email,
    staffRole,
  });
}

export async function PATCH(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isAdmin) {
    return NextResponse.json(
      { error: "Super Admin permissions required." },
      { status: 403 }
    );
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Server-side SUPABASE_SERVICE_ROLE_KEY is not configured.",
      },
      { status: 503 }
    );
  }

  const body = (await request.json()) as Partial<UpdateStaffBody>;
  if (!body.userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  if (body.action === "revoke_admin") {
    if (body.userId === ctx.userId) {
      return NextResponse.json(
        { error: "You cannot remove Admin access from your currently signed-in account." },
        { status: 400 }
      );
    }

    const [permDel, roleDel] = await Promise.all([
      adminClient.from("staff_permissions").delete().eq("user_id", body.userId),
      adminClient
        .from("user_roles")
        .delete()
        .eq("user_id", body.userId)
        .in("role", ["admin", "staff"]),
    ]);

    const delErr = permDel.error || roleDel.error;
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 400 });
    }

    await adminClient.from("audit_logs").insert({
      actor_id: ctx.userId,
      action: "admin_access_revoked",
      entity_type: "profiles",
      entity_id: body.userId,
      metadata: { kept_customer_profile: true },
    });

    return NextResponse.json({ revoked: true });
  }

  if (typeof body.isActive !== "boolean") {
    return NextResponse.json(
      { error: "isActive is required." },
      { status: 400 }
    );
  }

  if (body.userId === ctx.userId && !body.isActive) {
    return NextResponse.json(
      { error: "You cannot deactivate your own active Super Admin account." },
      { status: 400 }
    );
  }

  const nextStatus = body.isActive ? "approved" : "suspended";

  const [permRes, roleRes, profRes] = await Promise.all([
    adminClient
      .from("staff_permissions")
      .update({ is_active: body.isActive })
      .eq("user_id", body.userId),
    adminClient
      .from("user_roles")
      .update({ status: nextStatus, approved_by: ctx.userId })
      .eq("user_id", body.userId)
      .in("role", ["admin", "staff"]),
    adminClient
      .from("profiles")
      .update({ is_active: body.isActive })
      .eq("id", body.userId),
  ]);

  const err = permRes.error || roleRes.error || profRes.error;
  if (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  await adminClient.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: body.isActive ? "staff_account_activated" : "staff_account_deactivated",
    entity_type: "profiles",
    entity_id: body.userId,
    metadata: { is_active: body.isActive },
  });

  return NextResponse.json({ updated: true, isActive: body.isActive });
}
