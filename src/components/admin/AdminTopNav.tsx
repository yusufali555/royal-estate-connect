"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  FileCheck2,
  Inbox,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

interface AlertCounts {
  enquiries: number;
  matching: number;
  approvals: number;
  deals: number;
  verification: number;
  users: number;
}

interface ToastAlert {
  id: string;
  title: string;
  description: string;
  href: string;
}

export type AlertSoundPreset =
  | "loud_bell"
  | "urgent_beep"
  | "executive_chime"
  | "desk_siren";

const SOUND_LABELS: Record<AlertSoundPreset, string> = {
  loud_bell: "Loud Bell",
  urgent_beep: "Urgent Double Beep",
  executive_chime: "Loud 4-Note Chime",
  desk_siren: "Max Desk Alert",
};

function playAlertSound(preset: AlertSoundPreset) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      start: number,
      duration: number,
      type: OscillatorType = "triangle",
      peakGain = 0.45
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    if (preset === "loud_bell") {
      tone(880, now, 0.25, "triangle", 0.5);
      tone(1318.5, now, 0.25, "sine", 0.35);
      tone(1046.5, now + 0.2, 0.35, "triangle", 0.5);
    } else if (preset === "urgent_beep") {
      tone(987.77, now, 0.14, "square", 0.35);
      tone(987.77, now + 0.18, 0.14, "square", 0.35);
      tone(1318.5, now + 0.36, 0.24, "square", 0.4);
    } else if (preset === "executive_chime") {
      tone(523.25, now, 0.16, "triangle", 0.45);
      tone(659.25, now + 0.11, 0.16, "triangle", 0.45);
      tone(783.99, now + 0.22, 0.16, "triangle", 0.45);
      tone(1046.5, now + 0.33, 0.32, "triangle", 0.5);
    } else {
      // desk_siren (Max)
      tone(880, now, 0.18, "sawtooth", 0.45);
      tone(1174.66, now + 0.18, 0.18, "sawtooth", 0.45);
      tone(880, now + 0.36, 0.18, "sawtooth", 0.45);
      tone(1174.66, now + 0.54, 0.26, "sawtooth", 0.5);
    }
  } catch {
    // Browser may block autoplay before first user interaction.
  }
}

export function AdminTopNav() {
  const pathname = usePathname();
  const [counts, setCounts] = useState<AlertCounts>({
    enquiries: 0,
    matching: 0,
    approvals: 0,
    deals: 0,
    verification: 0,
    users: 0,
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundPreset, setSoundPreset] = useState<AlertSoundPreset>("loud_bell");
  const [toasts, setToasts] = useState<ToastAlert[]>([]);

  const soundRef = useRef(soundEnabled);
  const presetRef = useRef<AlertSoundPreset>(soundPreset);

  const lastSeenRef = useRef<{
    enquiryId: string | null;
    likeId: string | null;
    submissionId: string | null;
    initialized: boolean;
  }>({
    enquiryId: null,
    likeId: null,
    submissionId: null,
    initialized: false,
  });

  const pushToast = useCallback((toast: ToastAlert) => {
    setToasts((prev) => [toast, ...prev].slice(0, 3));
    if (soundRef.current) {
      playAlertSound(presetRef.current);
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.counts) {
        setCounts(data.counts);
      }

      const latestEnqId = data.latest?.enquiry?.id ?? null;
      const latestLikeId = data.latest?.like?.id ?? null;
      const latestSubId = data.latest?.flaggedSubmission?.id ?? null;

      if (!lastSeenRef.current.initialized) {
        lastSeenRef.current = {
          enquiryId: latestEnqId,
          likeId: latestLikeId,
          submissionId: latestSubId,
          initialized: true,
        };
        return;
      }

      if (latestEnqId && latestEnqId !== lastSeenRef.current.enquiryId) {
        lastSeenRef.current.enquiryId = latestEnqId;
        pushToast({
          id: `enq-${latestEnqId}`,
          title: `New Enquiry (${data.latest.enquiry.enquiry_code})`,
          description: `${data.latest.enquiry.visitor_name} requested property details.`,
          href: "/admin/enquiries",
        });
      }

      if (latestLikeId && latestLikeId !== lastSeenRef.current.likeId) {
        lastSeenRef.current.likeId = latestLikeId;
        pushToast({
          id: `like-${latestLikeId}`,
          title: "Customer Liked a Property",
          description: "A customer shortlisted a property—view it in Matching.",
          href: "/admin/matching",
        });
      }

      if (latestSubId && latestSubId !== lastSeenRef.current.submissionId) {
        lastSeenRef.current.submissionId = latestSubId;
        pushToast({
          id: `sub-${latestSubId}`,
          title: `Listing Needs Review (${data.latest.flaggedSubmission.submission_code})`,
          description: "A property submission is waiting in Approvals.",
          href: "/admin/approvals",
        });
      }
    } catch {
      // Ignore transient poll errors
    }
  }, [pushToast]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchAlerts();
    }, 0);
    const interval = setInterval(() => {
      void fetchAlerts();
    }, 15000);

    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null =
      null;

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        channel = supabase
          .channel("admin-live-alerts")
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "enquiries" },
            (payload) => {
              const row = payload.new as {
                id?: string;
                enquiry_code?: string;
                visitor_name?: string;
              };
              if (row?.id && row.id !== lastSeenRef.current.enquiryId) {
                lastSeenRef.current.enquiryId = row.id;
                pushToast({
                  id: `rt-enq-${row.id}`,
                  title: `New Enquiry (${row.enquiry_code || "ENQ"})`,
                  description: `${row.visitor_name || "Visitor"} requested property details.`,
                  href: "/admin/enquiries",
                });
              }
              void fetchAlerts();
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "saved_properties" },
            (payload) => {
              const row = payload.new as { id?: string };
              if (row?.id && row.id !== lastSeenRef.current.likeId) {
                lastSeenRef.current.likeId = row.id;
                pushToast({
                  id: `rt-like-${row.id}`,
                  title: "Customer Liked a Property",
                  description: "A customer shortlisted a property—check Matching.",
                  href: "/admin/matching",
                });
              }
              void fetchAlerts();
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "buyer_requirements" },
            (payload) => {
              const row = payload.new as { id?: string; requirement_code?: string };
              pushToast({
                id: `rt-breq-${row?.id || Date.now()}`,
                title: `New Buyer Requirement (${row?.requirement_code || "REQ"})`,
                description: "A buyer submitted a new property requirement.",
                href: "/admin/matching",
              });
              void fetchAlerts();
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "tenant_requirements" },
            (payload) => {
              const row = payload.new as { id?: string; requirement_code?: string };
              pushToast({
                id: `rt-treq-${row?.id || Date.now()}`,
                title: `New Tenant Requirement (${row?.requirement_code || "REQ"})`,
                description: "A tenant submitted a new rental requirement.",
                href: "/admin/matching",
              });
              void fetchAlerts();
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "property_submissions" },
            () => {
              void fetchAlerts();
            }
          )
          .subscribe();
      } catch {
        // Realtime optional; polling handles updates
      }
    }

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      if (channel && isSupabaseConfigured()) {
        try {
          const supabase = createClient();
          void supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [fetchAlerts, pushToast]);

  const navTabs = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, badge: 0 },
    {
      href: "/admin/enquiries",
      label: "Enquiries",
      icon: Inbox,
      badge: counts.enquiries,
    },
    {
      href: "/admin/matching",
      label: "Matching",
      icon: Sparkles,
      badge: counts.matching,
    },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: FileCheck2,
      badge: counts.approvals,
    },
    {
      href: "/admin/users",
      label: "Members",
      icon: Users,
      badge: counts.users,
    },
    {
      href: "/admin/deals",
      label: "Deals",
      icon: Activity,
      badge: counts.deals,
    },
    {
      href: "/admin/verification",
      label: "Verification",
      icon: ShieldCheck,
      badge: counts.verification,
    },
    {
      href: "/admin/audit-logs",
      label: "Audit Logs",
      icon: Lock,
      badge: 0,
    },
  ];

  return (
    <>
      <div className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <nav
            aria-label="Admin sections"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {navTabs.map((tab) => {
              const active =
                tab.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-white text-slate-900 font-semibold"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#9A7B4F] text-white"
                          : "bg-[#9A7B4F]/25 text-[#E5C99B]"
                      }`}
                    >
                      {tab.badge} new
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <select
              aria-label="Notification sound preset"
              value={soundPreset}
              onChange={(e) => {
                const next = e.target.value as AlertSoundPreset;
                presetRef.current = next;
                setSoundPreset(next);
                if (soundEnabled) playAlertSound(next);
              }}
              className="hidden rounded-lg border border-white/15 bg-slate-800 px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none sm:block cursor-pointer"
            >
              {Object.entries(SOUND_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                soundRef.current = next;
                setSoundEnabled(next);
                if (next) playAlertSound(soundPreset);
              }}
              title={soundEnabled ? "Mute alert sounds" : "Enable alert sounds"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#D6B88C]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span className="hidden md:inline">
                {soundEnabled ? "Sound On" : "Muted"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => playAlertSound(soundPreset)}
              className="rounded-lg border border-[#9A7B4F]/40 bg-[#9A7B4F]/20 px-2 py-1.5 text-[11px] font-semibold text-[#E5C99B] hover:bg-[#9A7B4F]/30 cursor-pointer"
            >
              Test
            </button>
          </div>
        </div>
      </div>

      {/* Live High-Priority Pop-Up Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-16 right-4 z-50 flex w-80 flex-col gap-2.5 lg:bottom-5">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-[#D6B88C]">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{t.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{t.description}</p>
                    <Link
                      href={t.href}
                      onClick={() =>
                        setToasts((prev) => prev.filter((x) => x.id !== t.id))
                      }
                      className="mt-2 inline-block rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                    >
                      Open Tab
                    </Link>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setToasts((prev) => prev.filter((x) => x.id !== t.id))
                  }
                  aria-label="Dismiss notification"
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
