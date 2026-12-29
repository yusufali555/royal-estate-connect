"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, X } from "lucide-react";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

function playNotificationChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66]; // A5 -> D6 soft chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.3);
    });
  } catch {
    // Ignore browser autoplay restrictions
  }
}

export function NotificationBell() {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const prevUnreadRef = useRef<number | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        signedIn: boolean;
        unreadCount: number;
        items: NotificationItem[];
      };
      setSignedIn(Boolean(data.signedIn));
      const nextUnread = data.unreadCount ?? 0;
      if (
        prevUnreadRef.current !== null &&
        nextUnread > prevUnreadRef.current
      ) {
        playNotificationChime();
      }
      prevUnreadRef.current = nextUnread;
      setUnreadCount(nextUnread);
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      void loadNotifications();
    }, 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadNotifications();
      }
    }, 30000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!signedIn) return null;

  async function handleMarkAllRead() {
    setUnreadCount(0);
    prevUnreadRef.current = 0;
    setItems((prev) => prev.map((i) => ({ ...i, is_read: true })));
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
  }

  async function handleItemClick(item: NotificationItem) {
    setOpen(false);
    if (!item.is_read) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, is_read: true } : x))
      );
      void fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", notificationId: item.id }),
      });
    }
    router.push(item.link || "/dashboard/notifications");
  }

  return (
    <div ref={wrapperRef}>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Notifications"
          className="fixed top-[84px] right-0 z-40 flex h-9 w-8 cursor-pointer items-center justify-center rounded-l-xl border border-r-0 border-[#9A7B4F]/40 bg-[#0F172A] text-white shadow-md transition-all hover:w-9 hover:bg-slate-800"
        >
          <Bell className="h-4 w-4 text-[#E5C99B]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 left-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white shadow-sm">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      )}

      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[1px]"
          />
          <aside
            role="dialog"
            aria-label="Notifications Sidebar"
            className="fixed inset-y-0 right-0 z-50 flex w-80 max-w-[85vw] flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3.5">
              <span className="text-sm font-bold text-slate-900">
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
              </span>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#9A7B4F] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Notifications"
                  className="cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-slate-500">
                  No notifications yet.
                </p>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleItemClick(item)}
                    className={`mb-1.5 block w-full cursor-pointer rounded-xl border px-3.5 py-3 text-left transition hover:bg-slate-50 ${
                      item.is_read
                        ? "border-slate-100 bg-white"
                        : "border-amber-200 bg-amber-50/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 line-clamp-1">
                        {item.title}
                      </p>
                      {!item.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-rose-600" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600 line-clamp-2">
                      {item.body}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-slate-200 bg-slate-50 p-3">
              <Link
                href="/dashboard/notifications"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
              >
                View all notifications &rarr;
              </Link>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
