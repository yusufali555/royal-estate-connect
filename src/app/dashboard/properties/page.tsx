import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Building2 } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format/currency";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState, AlertBanner } from "@/components/ui/States";

export default async function MyPropertiesPage() {
  const ctx = await getCurrentUserContext();

  if (!ctx.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }

  if (!ctx.userId) {
    redirect("/login?redirectTo=/dashboard/properties");
  }

  const supabase = await createClient();
  const { data: submissions } = supabase
    ? await supabase
        .from("property_submissions")
        .select(
          "id, submission_code, status, admin_notes, created_at, properties(id, public_listing_id, title, city, locality, asking_price, intent)"
        )
        .eq("submitted_by", ctx.userId)
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Property Submissions</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track review status privately. Properties remain hidden from the public until approved.
          </p>
        </div>
        <Link
          href="/dashboard/properties/submit"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Submit New Property
        </Link>
      </div>

      {!submissions || submissions.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No property submissions yet"
          description="Submit your first property to begin admin verification and receive qualified enquiries."
          action={
            <Link
              href="/dashboard/properties/submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Submit a Property
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {submissions.map((sub) => {
            const prop = Array.isArray(sub.properties)
              ? sub.properties[0]
              : sub.properties;
            return (
              <Card key={sub.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {sub.submission_code}
                      </span>
                      {prop?.public_listing_id && (
                        <span className="font-mono text-xs text-slate-400">
                          ({prop.public_listing_id})
                        </span>
                      )}
                      <Badge
                        variant={
                          sub.status === "published" || sub.status === "approved"
                            ? "success"
                            : sub.status === "rejected"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {sub.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {prop?.title || "Untitled Property"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {prop?.locality}, {prop?.city} •{" "}
                      {prop?.asking_price ? formatPrice(Number(prop.asking_price)) : ""}
                    </p>
                    {sub.admin_notes && (
                      <p className="mt-1 text-xs text-amber-800 bg-amber-50 rounded-md px-2.5 py-1">
                        Admin Note: {sub.admin_notes}
                      </p>
                    )}
                  </div>
                  {sub.status === "published" && prop?.id && (
                    <Link
                      href={`/properties/${prop.id}`}
                      className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      View Public Listing
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
