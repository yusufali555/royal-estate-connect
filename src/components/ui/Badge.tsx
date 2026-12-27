import React from "react";

type BadgeVariant =
  | "neutral"
  | "navy"
  | "bronze"
  | "success"
  | "warning"
  | "danger";

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  navy: "bg-slate-900 text-white border-slate-900",
  bronze: "bg-[#9A7B4F]/10 text-[#7D613B] border-[#9A7B4F]/25",
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-800 border-red-200",
};

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
