"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";
import { brandConfig } from "@/config/brand";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_STORAGE_KEY = "rex_pwa_prompt_dismissed_until";
const DISMISS_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 3000;

const emptySubscribe = () => () => {};

function getEnvironmentSnapshot(): {
  isStandalone: boolean;
  isIosSafari: boolean;
  isDismissedRecently: boolean;
} {
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in window.navigator &&
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua);

  let isDismissedRecently = false;
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (raw) {
      const until = Number(raw);
      if (Number.isFinite(until) && Date.now() < until) {
        isDismissedRecently = true;
      }
    }
  } catch {
    // Ignore storage errors
  }

  return {
    isStandalone,
    isIosSafari: isIos && isSafari,
    isDismissedRecently,
  };
}

const SERVER_SNAPSHOT = {
  isStandalone: true,
  isIosSafari: false,
  isDismissedRecently: true,
};

export function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedNow, setDismissedNow] = useState(false);
  const [delayElapsed, setDelayElapsed] = useState(false);

  const env = useSyncExternalStore(
    emptySubscribe,
    getEnvironmentSnapshot,
    () => SERVER_SNAPSHOT
  );

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);

    const timer = window.setTimeout(() => {
      setDelayElapsed(true);
    }, SHOW_DELAY_MS);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.clearTimeout(timer);
    };
  }, []);

  if (
    env.isStandalone ||
    env.isDismissedRecently ||
    dismissedNow ||
    !delayElapsed
  ) {
    return null;
  }

  function handleDismiss() {
    setDismissedNow(true);
    try {
      window.localStorage.setItem(
        DISMISS_STORAGE_KEY,
        String(Date.now() + DISMISS_DAYS_MS)
      );
    } catch {
      // Ignore storage errors
    }
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      setDismissedNow(true);
    }
  }

  return (
    <div
      role="region"
      aria-label="Install REX Home-Screen App"
      className="fixed bottom-16 left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-[#9A7B4F]/40 bg-white p-4 shadow-xl sm:left-auto sm:right-4 lg:bottom-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/app-icon.png"
            alt={`${brandConfig.shortName} App Icon`}
            className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover shadow-sm"
          />
          <div>
            <p className="text-sm font-bold text-slate-900">
              Install {brandConfig.shortName} App
            </p>
            {deferredPrompt ? (
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Add to your home screen for 1-tap access to listings &amp; instant updates.
              </p>
            ) : env.isIosSafari ? (
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Tap <Share className="inline h-3.5 w-3.5 text-[#9A7B4F]" />{" "}
                <span className="font-semibold text-slate-800">Share</span> then{" "}
                <span className="font-semibold text-slate-800">Add to Home Screen</span>.
              </p>
            ) : (
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Open browser menu (<span className="font-semibold text-slate-800">&#8942;</span>) &rarr;{" "}
                <span className="font-semibold text-slate-800">Add to Home screen</span> for faster app access.
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
        >
          Not now
        </button>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-[#9A7B4F]" />
            Install REX App
          </button>
        )}
      </div>
    </div>
  );
}
