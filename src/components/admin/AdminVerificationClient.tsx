"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface VerificationUserRow {
  roleId: string;
  userId: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
}

export function AdminVerificationClient({ rows }: { rows: VerificationUserRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function updateRole(roleId: string, status: "approved" | "rejected" | "suspended") {
    setError(null);
    setBusyId(roleId);
    try {
      const res = await fetch("/api/admin/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_role_status", roleId, status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role.");
    } finally {
      setBusyId(null);
    }
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-6 w-6" />}
        title="No user roles to review"
        description="Registered users and professional verification requests will appear here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {rows.map((r) => (
        <Card key={r.roleId}>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">{r.fullName}</span>
                <Badge variant="bronze">{r.role.replace("_", " ")}</Badge>
                <Badge
                  variant={
                    r.status === "approved"
                      ? "success"
                      : r.status === "pending"
                        ? "warning"
                        : "danger"
                  }
                >
                  {r.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">{r.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                isLoading={busyId === r.roleId}
                onClick={() => updateRole(r.roleId, "approved")}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                isLoading={busyId === r.roleId}
                onClick={() => updateRole(r.roleId, "rejected")}
              >
                Reject
              </Button>
              <Button
                size="sm"
                variant="danger"
                isLoading={busyId === r.roleId}
                onClick={() => updateRole(r.roleId, "suspended")}
              >
                Suspend
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
