import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  MessagesClient,
  type InternalMessageItem,
} from "@/components/dashboard/MessagesClient";
import { AlertBanner } from "@/components/ui/States";

export default async function MessagesPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }
  if (!ctx.userId) redirect("/login?redirectTo=/dashboard/messages");

  const supabase = await createClient();
  const { data } = supabase
    ? await supabase
        .from("internal_messages")
        .select("id, thread_type, thread_ref_id, body, is_flagged, created_at")
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-slate-900">Internal Messaging</h1>
        <p className="mt-1 text-sm text-slate-500">
          Communicate with our central operations team securely.
        </p>
      </div>
      <MessagesClient messages={(data ?? []) as InternalMessageItem[]} />
    </div>
  );
}
