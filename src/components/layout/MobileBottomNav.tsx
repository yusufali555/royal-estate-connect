"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FileText, Home, PlusCircle, Search, User } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const NAV_ITEMS = [
  { href: "/", key: "nav.home", icon: Home },
  { href: "/buy", key: "nav.explore", icon: Search },
  { href: "/dashboard/properties/submit", key: "nav.list", icon: PlusCircle },
  { href: "/dashboard/properties", key: "nav.submissions", icon: FileText },
  { href: "/dashboard/deals", key: "nav.deals", icon: Building2 },
  { href: "/dashboard", key: "nav.account", icon: User },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-6">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : item.href === "/dashboard" || item.href === "/dashboard/properties"
                ? pathname === item.href
                : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition ${
                active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <item.icon
                className={`h-4 w-4 ${active ? "text-[#9A7B4F]" : "text-slate-400"}`}
              />
              <span>{t(item.key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
