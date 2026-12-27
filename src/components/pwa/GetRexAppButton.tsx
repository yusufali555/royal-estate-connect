"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Share, X } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { Modal } from "@/components/ui/Modal";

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

export function GetRexAppButton({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);

  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    getIsStandalone,
    () => false
  );

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (isStandalone) {
    return null;
  }

  async function handleClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuideModal(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 cursor-pointer ${
          compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-1.5 text-xs"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/app-icon.png"
          alt={brandConfig.shortName}
          className="h-5 w-5 rounded-md object-cover"
        />
        <span>Get {brandConfig.shortName} App</span>
      </button>

      <Modal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title={`Install ${brandConfig.shortName} Homescreen App`}
        description="Add Royal Estate Connect (REX) directly to your home screen—no app store required."
      >
        <div className="space-y-4 text-sm text-slate-700">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/app-icon.png"
              alt={brandConfig.shortName}
              className="h-11 w-11 rounded-xl object-cover"
            />
            <div>
              <p className="font-semibold text-slate-900">{brandConfig.shortName}</p>
              <p className="text-xs text-slate-500">{brandConfig.name}</p>
            </div>
          </div>

          <div className="space-y-2 text-xs leading-relaxed text-slate-600">
            <p className="flex items-start gap-2">
              <Share className="h-4 w-4 shrink-0 text-[#9A7B4F] mt-0.5" />
              <span>
                <strong>iPhone / iPad (Safari):</strong> Tap the <strong>Share</strong>{" "}
                button at the bottom, then tap <strong>Add to Home Screen</strong>.
              </span>
            </p>
            <p>
              <strong>Android (Chrome) / Desktop:</strong> Open your browser menu (
              <strong>⋮</strong>) and tap <strong>Install App</strong> or{" "}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
