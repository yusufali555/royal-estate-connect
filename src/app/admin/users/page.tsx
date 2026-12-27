import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export default async function AdminUsersPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/admin/users");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const [profilesRes, rolesRes] = supabase
    ? await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, phone, city, state, verification_status, is_active, created_at")
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("user_roles").select("user_id, role, status"),
      ])
    : [{ data: [] }, { data: [] }];

  const rolesByUser = new Map<string, { role: string; status: string }[]>();
  for (const r of rolesRes.data ?? []) {
    const arr = rolesByUser.get(r.user_id) ?? [];
    arr.push({ role: r.role, status: r.status });
    rolesByUser.set(r.user_id, arr);
  }

  const members = profilesRes.data ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Members &amp; User Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View registered buyers, owners, brokers, channel partners, builders, and staff details.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/verification"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Role Approvals
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            &larr; Admin Overview
          </Link>
        </div>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No members registered yet"
          description="Registered users will appear here with their private contact details and roles."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Full Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Mobile</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => {
              const userRoles = rolesByUser.get(m.id) ?? [];
              return (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {m.full_name}
                  </TableCell>
                  <TableCell className="text-xs">{m.email}</TableCell>
                  <TableCell className="text-xs font-mono">
                    {m.phone || "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {m.city || m.state
                      ? [m.city, m.state].filter(Boolean).join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {userRoles.length === 0 ? (
                        <span className="text-xs text-slate-400">None</span>
                      ) : (
                        userRoles.map((ur, idx) => (
                          <Badge
                            key={idx}
                            variant={
                              ur.status === "approved"
                                ? "success"
                                : ur.status === "pending"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {ur.role.replace("_", " ")} ({ur.status})
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={m.is_active ? "navy" : "danger"}>
                      {m.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {new Date(m.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
