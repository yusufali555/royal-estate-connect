import type { UserContext } from "@/lib/auth/session";
import type { StaffRoleType } from "@/types/database";

/**
 * Checks if the authenticated user has Super Admin access or one of the
 * required granular staff roles.
 */
export function hasStaffModuleAccess(
  ctx: UserContext,
  allowedRoles: StaffRoleType[]
): boolean {
  if (!ctx.userId || !ctx.isInternalStaff) return false;
  if (ctx.isAdmin) return true;

  return ctx.staffPermissions.some(
    (sp) =>
      sp.is_active &&
      (sp.staff_role === "super_admin" || allowedRoles.includes(sp.staff_role))
  );
}
