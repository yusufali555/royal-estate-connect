"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, BellRing, X } from "lucide-react";

export interface AttentionEnquiryPreview {
  enquiry_code: string;
  visitor_name: string;
  visitor_phone: string;
  property_title: string | null;
}

export interface AttentionSubmissionPreview {
  submission_code: string;
  title: string;
  locality: string;
}

export function AdminAttentionPopup({
  newEnquiriesCount,
  pendingApprovalsCount,
  pendingRequirementsCount,
  pendingVerificationCount,
  newUsersCount,
  recentEnquiries,
  recentSubmissions,
}: {
  newEnquiriesCount: number;
  pendingApprovalsCount: number;
  pendingRequirementsCount: number;
  pendingVerificationCount: number;
  newUsersCount: number;
  recentEnquiries: AttentionEnquiryPreview[];
  recentSubmissions: AttentionSubmissionPreview[];
}) {
  const totalAttention =
    newEnquiriesCount +
    pendingApprovalsCount +
    pendingRequirementsCount +
    pendingVerificationCount;

  const [dismissed, setDismissed] = useState(false);

  if (dismissed || (totalAttention === 0 && newUsersCount === 0)) {
    return null;
  }

  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-rose-500/40 bg-gradient-to-br from-rose-50 via-white to-amber-50 p-5 shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm">
            <BellRing className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Attention Required in Admin Command Centre
            </p>
            <p className="text-xs text-slate-600">
              Review pending enquiries, listings, requirements, and verifications below so nothing goes unnoticed.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss attention popup"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" />
          Dismiss
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {newEnquiriesCount > 0 && (
          <Link
            href="/admin/enquiries"
            className="flex items-center justify-between rounded-xl border border-rose-200 bg-white p-3 text-xs transition hover:border-rose-400"
          >
            <div>
              <p className="font-bold text-rose-700">{newEnquiriesCount} New Enquir{newEnquiriesCount === 1 ? "y" : "ies"}</p>
              <p className="text-[11px] text-slate-500">Tap to open Enquiry Inbox</p>
            </div>
            <ArrowRight className="h-4 w-4 text-rose-600" />
          </Link>
        )}

        {pendingApprovalsCount > 0 && (
          <Link
            href="/admin/approvals"
            className="flex items-center justify-between rounded-xl border border-amber-200 bg-white p-3 text-xs transition hover:border-amber-400"
          >
            <div>
              <p className="font-bold text-amber-800">{pendingApprovalsCount} Listing{pendingApprovalsCount === 1 ? "" : "s"} to Review</p>
              <p className="text-[11px] text-slate-500">Tap to review Approvals</p>
            </div>
            <ArrowRight className="h-4 w-4 text-amber-700" />
          </Link>
        )}

        {pendingRequirementsCount > 0 && (
          <Link
            href="/admin/matching"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs transition hover:border-slate-400"
          >
            <div>
              <p className="font-bold text-slate-900">{pendingRequirementsCount} New Requirement{pendingRequirementsCount === 1 ? "" : "s"}</p>
              <p className="text-[11px] text-slate-500">Tap to match properties</p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-700" />
          </Link>
        )}

        {pendingVerificationCount > 0 && (
          <Link
            href="/admin/verification"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs transition hover:border-slate-400"
          >
            <div>
              <p className="font-bold text-slate-900">{pendingVerificationCount} Role Verification{pendingVerificationCount === 1 ? "" : "s"}</p>
              <p className="text-[11px] text-slate-500">Brokers / CPs / Builders</p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-700" />
          </Link>
        )}
      </div>

      {(recentEnquiries.length > 0 || recentSubmissions.length > 0) && (
        <div className="mt-4 grid gap-3 border-t border-rose-200/70 pt-3 text-xs sm:grid-cols-2">
          {recentEnquiries.length > 0 && (
            <div className="space-y-1">
              <p className="flex items-center gap-1 font-semibold text-slate-800">
                <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                Latest New Enquiries:
              </p>
              {recentEnquiries.slice(0, 3).map((e) => (
                <p key={e.enquiry_code} className="text-[11px] text-slate-700">
                  <strong className="font-mono">{e.enquiry_code}</strong> &bull; {e.visitor_name} ({e.visitor_phone})
                  {e.property_title ? ` — ${e.property_title}` : ""}
                </p>
              ))}
            </div>
          )}

          {recentSubmissions.length > 0 && (
            <div className="space-y-1">
              <p className="flex items-center gap-1 font-semibold text-slate-800">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                Latest Pending Submissions:
              </p>
              {recentSubmissions.slice(0, 3).map((s) => (
                <p key={s.submission_code} className="text-[11px] text-slate-700">
                  <strong className="font-mono">{s.submission_code}</strong> &bull; {s.title} ({s.locality})
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
