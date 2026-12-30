"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const emptySubscribe = () => () => {};

function getIsStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in window.navigator &&
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true)
  );
}

export function InstallAdminAppButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    getIsStandalone,
    () => true
  );

  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  if (isStandalone) return null;

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setHint(
      "In Chrome/Safari menu, tap 'Install app' or 'Add to Home screen' while on this /admin/login page."
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
      >
        <Download className="h-3.5 w-3.5 text-[#9A7B4F]" />
        Install REX Admin App
      </button>
      {hint && (
        <p className="text-center text-[11px] text-slate-500">{hint}</p>
      )}
    </div>
  );
}
