import React from "react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { AdminTopNav } from "@/components/admin/AdminTopNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getCurrentUserContext();
  const showAdminBar = ctx.configured && Boolean(ctx.userId) && ctx.isInternalStaff;

  return (
    <div>
      {showAdminBar && <AdminTopNav />}
      {children}
    </div>
  );
}
