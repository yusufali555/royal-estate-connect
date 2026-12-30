import type { Metadata } from "next";
import React from "react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { AdminTopNav } from "@/components/admin/AdminTopNav";

export const metadata: Metadata = {
  title: "REX Admin — Command Centre",
  description: "Dedicated back-office Admin Command Centre for Royal Estate Connect.",
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "REX Admin",
  },
};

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
