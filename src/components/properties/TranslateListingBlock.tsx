"use client";

import React, { useState } from "react";
import { Languages } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function TranslateListingButton({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { lang, t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [translated, setTranslated] = useState<{
    lang: string;
    title: string;
    description: string;
  } | null>(null);

  if (lang === "en") return null;

  const showingTranslated = translated !== null && translated.lang === lang;

  async function handleTranslate() {
    if (showingTranslated) {
      setTranslated(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, targetLang: lang }),
      });
      const data = await res.json();
      if (res.ok) {
        setTranslated({
          lang,
          title: data.translatedTitle || title,
          description: data.translatedDescription || description,
        });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleTranslate}
        disabled={loading}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#9A7B4F]/40 bg-[#9A7B4F]/10 px-3 py-1.5 text-xs font-semibold text-[#7D613B] transition hover:bg-[#9A7B4F]/20 disabled:opacity-60"
      >
        <Languages className="h-3.5 w-3.5" />
        {loading
          ? t("prop.translating")
          : showingTranslated
            ? t("prop.showOriginal")
            : t("prop.translateBtn")}
      </button>

      {showingTranslated && translated && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-sm font-bold text-slate-900">{translated.title}</p>
          <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-700">
            {translated.description}
          </p>
        </div>
      )}
    </div>
  );
}
