import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export default async function NotificationsPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/notifications");

  const supabase = await createClient();
  const { data: items } = supabase
    ? await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", ctx.userId)
        .order("created_at", { ascending: false })
        .limit(40)
    : { data: [] };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            Updates on approvals, enquiries, requirement matches, and deals.
          </p>
        </div>
        <Link href="/dashboard" className="text-xs font-semibold text-slate-700 hover:underline">
          &larr; Dashboard
        </Link>
      </div>

      {!items || items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You are all caught up"
          description="In-app notifications for property reviews, enquiries, and deal updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={n.is_read ? "neutral" : "bronze"}>
                      {n.event_type.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-xs text-slate-400">
                      {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.message}</p>
                </div>
                {n.link_url && (
                  <Link
                    href={n.link_url}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Open
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
