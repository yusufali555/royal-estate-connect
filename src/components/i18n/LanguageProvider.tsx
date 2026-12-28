"use client";

import React, { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { Globe } from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  translate,
  type Language,
  type TranslationKey,
} from "@/lib/i18n/translations";

const LANG_STORAGE_KEY = "rex_lang";
const LANG_EVENT = "rex-lang-change";

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  t: (key) => translate("en", key),
});

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getLangSnapshot(): Language {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (
      stored === "hi" ||
      stored === "gu" ||
      stored === "hinglish" ||
      stored === "en"
    ) {
      return stored;
    }
  } catch {
    // Ignore storage error
  }
  return "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<Language>(
    subscribeLang,
    getLangSnapshot,
    () => "en"
  );

  const setLang = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
      document.cookie = `${LANG_STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage error
    }
    window.dispatchEvent(new Event(LANG_EVENT));
  }, []);

  const t = useCallback((key: TranslationKey) => translate(lang, key), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function T({ k }: { k: TranslationKey }) {
  const { t } = useLanguage();
  return <>{t(k)}</>;
}

export function LanguageSwitcher({
  compact = false,
  showLabel = false,
}: {
  compact?: boolean;
  showLabel?: boolean;
}) {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className={compact ? "inline-flex items-center" : "space-y-1.5"}>
      {showLabel && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Globe className="h-3.5 w-3.5 text-[#9A7B4F]" />
          {t("lang.choose")}
        </p>
      )}
      <div
        role="group"
        aria-label="Select language"
        className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
      >
        {LANGUAGE_OPTIONS.map((opt) => {
          const active = lang === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLang(opt.code)}
              className={`cursor-pointer rounded-md font-semibold transition ${
                compact ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
              } ${
                active
                  ? "bg-[#0F172A] text-white shadow-xs"
                  : "text-slate-600 hover:bg-white hover:text-slate-900"
              }`}
            >
              {compact ? opt.short : opt.nativeLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
