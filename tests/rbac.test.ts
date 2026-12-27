import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasStaffModuleAccess } from "../src/lib/auth/permissions.ts";
import type { UserContext } from "../src/lib/auth/session.ts";

function makeContext(overrides: Partial<UserContext>): UserContext {
  return {
    configured: true,
    userId: "user-1",
    email: "user@example.com",
    profile: null,
    roles: [],
    staffPermissions: [],
    isAdmin: false,
    isInternalStaff: false,
    ...overrides,
  };
}

describe("Staff RBAC Module Access", () => {
  it("denies non-staff users", () => {
    const ctx = makeContext({ isInternalStaff: false });
    assert.equal(hasStaffModuleAccess(ctx, ["enquiry_manager"]), false);
  });

  it("grants Super Admin unrestricted access", () => {
    const ctx = makeContext({ isAdmin: true, isInternalStaff: true });
    assert.equal(hasStaffModuleAccess(ctx, ["finance_manager"]), true);
    assert.equal(hasStaffModuleAccess(ctx, ["property_verification_staff"]), true);
  });

  it("restricts specialized staff to their assigned modules", () => {
    const ctx = makeContext({
      isInternalStaff: true,
      staffPermissions: [
        {
          id: "sp-1",
          user_id: "user-1",
          staff_role: "enquiry_manager",
          permissions: {},
          is_active: true,
          created_at: "",
          updated_at: "",
        },
      ],
    });
    assert.equal(hasStaffModuleAccess(ctx, ["enquiry_manager"]), true);
    assert.equal(hasStaffModuleAccess(ctx, ["finance_manager"]), false);
  });
});
