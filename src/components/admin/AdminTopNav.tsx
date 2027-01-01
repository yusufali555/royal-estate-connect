"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  FileCheck2,
  Inbox,
  LayoutDashboard,
  Lock,
  MessageCircle,
  ShieldCheck,
  SlidersHorizontal,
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
  const [alerts, setAlerts] = useState<ToastAlert[]>([]);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [dock, setDock] = useState<{ side: "left" | "right"; y: number }>({
    side: "right",
    y: 120,
  });
  const [dragging, setDragging] = useState(false);

  const soundRef = useRef(soundEnabled);
  const presetRef = useRef<AlertSoundPreset>(soundPreset);
  const dragStateRef = useRef<{
    pointerId: number;
    startPointerX: number;
    startPointerY: number;
    startY: number;
    moved: boolean;
  } | null>(null);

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
    setAlerts((prev) => [toast, ...prev].slice(0, 10));
    if (soundRef.current) {
      playAlertSound(presetRef.current);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const clampY = (y: number) =>
      Math.min(Math.max(8, y), Math.max(8, window.innerHeight - 44));
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem("rex_admin_notif_dock_v1");
        if (saved) {
          const parsed = JSON.parse(saved) as { side?: string; y?: number };
          if (
            (parsed.side === "left" || parsed.side === "right") &&
            typeof parsed.y === "number"
          ) {
            setDock({ side: parsed.side, y: clampY(parsed.y) });
            return;
          }
        }
      } catch {
        // ignore storage errors
      }
      setDock({ side: "right", y: clampY(120) });
    });
    function onResize() {
      setDock((prev) => ({ ...prev, y: clampY(prev.y) }));
    }
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!alertsOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setAlertsOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [alertsOpen]);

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
      if (document.visibilityState === "visible") {
        void fetchAlerts();
      }
    }, 30000);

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
    {
      href: "/admin/intelligence",
      label: "Intelligence",
      icon: BarChart3,
      badge: 0,
    },
    {
      href: "/admin/whatsapp",
      label: "WhatsApp",
      icon: MessageCircle,
      badge: counts.enquiries,
    },
    {
      href: "/admin/settings",
      label: "Settings & Ads",
      icon: SlidersHorizontal,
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
                playAlertSound(next);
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
          </div>
        </div>
      </div>

      {/* Edge-Docked Side Notification Bar (Left or Right) */}
      {(() => {
        const totalPending =
          counts.enquiries +
          counts.matching +
          counts.approvals +
          counts.deals +
          counts.verification;
        const badgeCount = alerts.length > 0 ? alerts.length : totalPending;
        const isLeft = dock.side === "left";
        const clampY = (y: number) =>
          typeof window === "undefined"
            ? y
            : Math.min(Math.max(8, y), Math.max(8, window.innerHeight - 44));
        const getNextDock = (clientX: number, dy: number, startY: number) => ({
          side: (typeof window !== "undefined" && clientX < window.innerWidth / 2
            ? "left"
            : "right") as "left" | "right",
          y: clampY(startY + dy),
        });

        return (
          <>
            {!alertsOpen && (
              <button
                type="button"
                onPointerDown={(e) => {
                  if (e.button !== 0 && e.pointerType === "mouse") return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragStateRef.current = {
                    pointerId: e.pointerId,
                    startPointerX: e.clientX,
                    startPointerY: e.clientY,
                    startY: dock.y,
                    moved: false,
                  };
                  setDragging(true);
                }}
                onPointerMove={(e) => {
                  const drag = dragStateRef.current;
                  if (!drag || drag.pointerId !== e.pointerId) return;
                  const dx = e.clientX - drag.startPointerX;
                  const dy = e.clientY - drag.startPointerY;
                  if (!drag.moved && Math.hypot(dx, dy) > 5) drag.moved = true;
                  if (drag.moved) setDock(getNextDock(e.clientX, dy, drag.startY));
                }}
                onPointerUp={(e) => {
                  const drag = dragStateRef.current;
                  if (!drag || drag.pointerId !== e.pointerId) return;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  dragStateRef.current = null;
                  setDragging(false);
                  if (!drag.moved) {
                    setAlertsOpen(true);
                    return;
                  }
                  const finalDock = getNextDock(
                    e.clientX,
                    e.clientY - drag.startPointerY,
                    drag.startY
                  );
                  setDock(finalDock);
                  try {
                    window.localStorage.setItem(
                      "rex_admin_notif_dock_v1",
                      JSON.stringify(finalDock)
                    );
                  } catch {
                    // ignore
                  }
                }}
                onPointerCancel={(e) => {
                  const drag = dragStateRef.current;
                  if (!drag || drag.pointerId !== e.pointerId) return;
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  dragStateRef.current = null;
                  setDragging(false);
                }}
                aria-label="Open Admin Side Notification Bar"
                title="Drag up/down or to left/right edge • Click to open notifications"
                style={
                  isLeft
                    ? { left: 0, top: `${dock.y}px` }
                    : { right: 0, top: `${dock.y}px` }
                }
                className={`fixed z-40 flex h-9 w-[34px] touch-none select-none items-center justify-center border-[#9A7B4F]/40 bg-[#0F172A] text-white shadow-md hover:bg-slate-800 ${
                  isLeft
                    ? "rounded-r-xl border border-l-0"
                    : "rounded-l-xl border border-r-0"
                } ${dragging ? "cursor-grabbing scale-105" : "cursor-grab"}`}
              >
                <Bell className="h-4 w-4 text-[#E5C99B]" />
                {badgeCount > 0 && (
                  <span
                    className={`absolute -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white shadow-sm ${
                      isLeft ? "right-0.5" : "left-0.5"
                    }`}
                  >
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
              </button>
            )}

            {alertsOpen && (
              <>
                <div
                  onClick={() => setAlertsOpen(false)}
                  aria-hidden="true"
                  className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[1px]"
                />
                <aside
                  role="dialog"
                  aria-label="Admin Notifications Sidebar"
                  className={`fixed inset-y-0 z-50 flex w-80 max-w-[85vw] flex-col border-slate-200 bg-white text-slate-900 shadow-2xl ${
                    isLeft ? "left-0 border-r" : "right-0 border-l"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3.5">
                    <span className="text-sm font-bold text-slate-900">
                      Admin Notifications {alerts.length > 0 ? `(${alerts.length})` : ""}
                    </span>
                    <div className="flex items-center gap-3">
                      {alerts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAlerts([])}
                          className="cursor-pointer text-[11px] font-semibold text-[#9A7B4F] hover:underline"
                        >
                          Clear all
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAlertsOpen(false)}
                        aria-label="Close Notifications"
                        className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="border-b border-slate-100 bg-slate-50/60 px-3 py-2.5">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Pending Attention
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <Link
                        href="/admin/enquiries"
                        onClick={() => setAlertsOpen(false)}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Enquiries</span>
                        <span className="font-bold text-slate-900">{counts.enquiries}</span>
                      </Link>
                      <Link
                        href="/admin/approvals"
                        onClick={() => setAlertsOpen(false)}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Approvals</span>
                        <span className="font-bold text-slate-900">{counts.approvals}</span>
                      </Link>
                      <Link
                        href="/admin/matching"
                        onClick={() => setAlertsOpen(false)}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Matching</span>
                        <span className="font-bold text-slate-900">{counts.matching}</span>
                      </Link>
                      <Link
                        href="/admin/verification"
                        onClick={() => setAlertsOpen(false)}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Verification</span>
                        <span className="font-bold text-slate-900">{counts.verification}</span>
                      </Link>
                    </div>
                  </div>

                  <div className="flex-1 divide-y divide-slate-100 overflow-y-auto p-2">
                    {alerts.length === 0 ? (
                      <p className="px-4 py-10 text-center text-xs text-slate-500">
                        No new live alerts yet. New enquiries, likes, requirements, and submissions will appear here.
                      </p>
                    ) : (
                      alerts.map((a) => (
                        <Link
                          key={a.id}
                          href={a.href}
                          onClick={() => {
                            setAlerts((prev) => prev.filter((x) => x.id !== a.id));
                            setAlertsOpen(false);
                          }}
                          className="mb-1.5 block rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-3 transition hover:bg-slate-50"
                        >
                          <p className="text-xs font-semibold text-slate-900">
                            {a.title}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                            {a.description}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </aside>
              </>
            )}
          </>
        );
      })()}
    </>
  );
}
