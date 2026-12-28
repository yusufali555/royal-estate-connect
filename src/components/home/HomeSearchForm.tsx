"use client";

import React from "react";
import { MapPin, Search } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function HomeSearchForm() {
  const { t } = useLanguage();

  return (
    <form
      action="/search"
      method="GET"
      className="grid gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-3.5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] sm:grid-cols-12"
    >
      <div className="sm:col-span-3">
        <label htmlFor="category" className="sr-only">
          Category
        </label>
        <select
          id="category"
          name="category"
          className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="buy">{t("home.searchBuy")}</option>
          <option value="rent">{t("home.searchRent")}</option>
          <option value="commercial">{t("home.searchCommercial")}</option>
          <option value="land">{t("home.searchLand")}</option>
          <option value="projects">{t("home.searchProjects")}</option>
        </select>
      </div>
      <div className="relative sm:col-span-6">
        <label htmlFor="q" className="sr-only">
          Locality or City
        </label>
        <MapPin className="pointer-events-none absolute left-3.5 top-4 h-4 w-4 text-[#9A7B4F]" />
        <input
          id="q"
          name="q"
          type="text"
          placeholder={t("home.searchPlaceholder")}
          className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
      </div>
      <div className="sm:col-span-3">
        <button
          type="submit"
          className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Search className="h-4 w-4" />
          {t("home.searchBtn")}
        </button>
      </div>
    </form>
  );
}
