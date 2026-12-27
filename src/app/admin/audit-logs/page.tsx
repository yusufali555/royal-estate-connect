import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { AlertBanner } from "@/components/ui/States";

export default async function AdminAuditLogsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/admin/audit-logs");
  if (!ctx.isInternalStaff) redirect("/dashboard");

  const supabase = await createClient();
  const { data: logs } = supabase
    ? await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(80)
    : { data: [] };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Security &amp; Audit Logs</h1>
          <p className="mt-1 text-sm text-slate-500">
            Append-only log of sensitive data access, approvals, and brokerage changes.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          &larr; Admin Overview
        </Link>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Actor ID</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(logs ?? []).map((log) => (
            <TableRow key={log.id}>
              <TableCell className="whitespace-nowrap text-xs">
                {new Date(log.created_at).toLocaleString()}
              </TableCell>
              <TableCell className="font-mono text-xs font-semibold text-slate-900">
                {log.action}
              </TableCell>
              <TableCell className="text-xs">
                {log.entity_type}
                {log.entity_id ? ` (${String(log.entity_id).slice(0, 8)}…)` : ""}
              </TableCell>
              <TableCell className="font-mono text-xs text-slate-500">
                {log.actor_id ? `${String(log.actor_id).slice(0, 8)}…` : "system"}
              </TableCell>
              <TableCell className="max-w-xs truncate font-mono text-xs text-slate-500">
                {JSON.stringify(log.metadata)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
