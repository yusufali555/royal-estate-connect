import { createClient } from "@/lib/supabase/server";
import type {
  Profile,
  StaffPermissionRecord,
  UserRoleRecord,
} from "@/types/database";

export interface UserContext {
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  roles: UserRoleRecord[];
  staffPermissions: StaffPermissionRecord[];
  isAdmin: boolean;
  isInternalStaff: boolean;
}

export async function getCurrentUserContext(): Promise<UserContext> {
  const supabase = await createClient();

  if (!supabase) {
    return {
      configured: false,
      userId: null,
      email: null,
      profile: null,
      roles: [],
      staffPermissions: [],
      isAdmin: false,
      isInternalStaff: false,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      configured: true,
      userId: null,
      email: null,
      profile: null,
      roles: [],
      staffPermissions: [],
      isAdmin: false,
      isInternalStaff: false,
    };
  }

  const [profileRes, rolesRes, staffRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("*").eq("user_id", user.id),
    supabase
      .from("staff_permissions")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  const roles = (rolesRes.data ?? []) as UserRoleRecord[];
  const staffPermissions = (staffRes.data ?? []) as StaffPermissionRecord[];

  const isAdmin =
    roles.some((r) => r.role === "admin" && r.status === "approved") ||
    staffPermissions.some((s) => s.staff_role === "super_admin" && s.is_active);

  const isInternalStaff =
    isAdmin ||
    roles.some((r) => r.role === "staff" && r.status === "approved") ||
    staffPermissions.some((s) => s.is_active);

  return {
    configured: true,
    userId: user.id,
    email: user.email ?? null,
    profile: (profileRes.data as Profile | null) ?? null,
    roles,
    staffPermissions,
    isAdmin,
    isInternalStaff,
  };
}
