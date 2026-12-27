"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export interface BriefingVisit {
  id: string;
  scheduled_for: string;
  status: string;
  notes: string | null;
  property_code: string | null;
  property_title: string | null;
  locality: string | null;
  city: string | null;
  full_address: string | null;
  google_maps_link: string | null;
  owner_name: string | null;
  owner_mobile: string | null;
  requester_name: string | null;
  requester_phone: string | null;
}

export interface BriefingEnquiry {
  enquiry_code: string;
  visitor_name: string;
  visitor_phone: string;
  property_code: string | null;
  property_title: string | null;
  budget: string | null;
}

export interface BriefingContact {
  id: string;
  name: string;
  phone: string;
  source: "team" | "custom";
}

interface AdminWhatsAppBriefingProps {
  visits: BriefingVisit[];
  openEnquiries: BriefingEnquiry[];
  teamContacts: BriefingContact[];
  todayKey: string;
  tomorrowKey: string;
}

type DayScope = "tomorrow" | "today" | "upcoming";

const STORAGE_CONTACTS_KEY = "rex_wa_briefing_contacts_v1";
const STORAGE_LAST_NUMBER_KEY = "rex_wa_briefing_last_number_v1";
const STORAGE_GROUP_LINK_KEY = "rex_wa_briefing_group_link_v1";

function toIstDateKey(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatIstTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

function formatIstDateLabel(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
}

/**
 * Normalizes a phone string for wa.me links.
 * 10-digit Indian mobile numbers get "91" prepended automatically.
 */
function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

function buildBriefingMessage(
  scope: DayScope,
  visits: BriefingVisit[],
  openEnquiries: BriefingEnquiry[],
  todayKey: string,
  tomorrowKey: string
): string {
  const filtered = visits.filter((v) => {
    const key = toIstDateKey(v.scheduled_for);
    if (scope === "today") return key === todayKey;
    if (scope === "tomorrow") return key === tomorrowKey;
    return key >= todayKey;
  });

  const heading =
    scope === "tomorrow"
      ? `Tomorrow (${formatIstDateLabel(`${tomorrowKey}T12:00:00+05:30`)})`
      : scope === "today"
        ? `Today (${formatIstDateLabel(`${todayKey}T12:00:00+05:30`)})`
        : "Upcoming Schedule";

  const lines: string[] = [
    `*REX Daily Briefing — ${heading}*`,
    "Royal Estate Connect",
    "",
  ];

  if (filtered.length === 0) {
    lines.push(`No site visits scheduled for ${heading.toLowerCase()}.`);
  } else {
    lines.push(`*Site Visits (${filtered.length}):*`);
    filtered.forEach((v, idx) => {
      const datePart =
        scope === "upcoming" ? `${formatIstDateLabel(v.scheduled_for)}, ` : "";
      const timePart = formatIstTime(v.scheduled_for);
      const title = v.property_title || "Property Visit";
      const code = v.property_code ? ` (${v.property_code})` : "";
      const area = [v.locality, v.city].filter(Boolean).join(", ");
      const address = v.full_address || area || "Address not set";
      const visitor = [v.requester_name, v.requester_phone]
        .filter(Boolean)
        .join(" - ");
      const owner = [v.owner_name, v.owner_mobile]
        .filter(Boolean)
        .join(" - ");

      lines.push(
        `${idx + 1}. *${datePart}${timePart}* — ${title}${code} [${v.status}]`
      );
      lines.push(`   Address: ${address}`);
      if (v.google_maps_link) {
        lines.push(`   Maps: ${v.google_maps_link}`);
      }
      if (visitor) {
        lines.push(`   Client/Broker: ${visitor}`);
      }
      if (owner) {
        lines.push(`   Owner/Contact: ${owner}`);
      }
      if (v.notes) {
        lines.push(`   Note: ${v.notes}`);
      }
      lines.push("");
    });
  }

  if (openEnquiries.length > 0) {
    lines.push(`*New Enquiries to Follow Up (${openEnquiries.length}):*`);
    openEnquiries.slice(0, 5).forEach((e) => {
      const propLabel = e.property_code
        ? `${e.property_code}${e.property_title ? ` (${e.property_title})` : ""}`
        : "General Enquiry";
      const budget = e.budget ? ` | Budget: ${e.budget}` : "";
      lines.push(
        `• ${e.enquiry_code}: ${e.visitor_name} (${e.visitor_phone}) — ${propLabel}${budget}`
      );
    });
  }

  return lines.join("\n").trim();
}

export function AdminWhatsAppBriefing({
  visits,
  openEnquiries,
  teamContacts,
  todayKey,
  tomorrowKey,
}: AdminWhatsAppBriefingProps) {
  const [scope, setScope] = useState<DayScope>("tomorrow");
  const [phoneInput, setPhoneInput] = useState<string>("");
  const [groupLink, setGroupLink] = useState<string>("");
  const [customContacts, setCustomContacts] = useState<BriefingContact[]>([]);
  const [editedMessage, setEditedMessage] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [copied, setCopied] = useState(false);
  const [groupOpened, setGroupOpened] = useState(false);

  const generatedMessage = useMemo(
    () => buildBriefingMessage(scope, visits, openEnquiries, todayKey, tomorrowKey),
    [scope, visits, openEnquiries, todayKey, tomorrowKey]
  );

  const messageText = editedMessage ?? generatedMessage;

  // Load saved custom contacts & last used phone from localStorage after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const rawContacts = window.localStorage.getItem(STORAGE_CONTACTS_KEY);
        if (rawContacts) {
          const parsed = JSON.parse(rawContacts) as BriefingContact[];
          if (Array.isArray(parsed)) {
            setCustomContacts(parsed);
          }
        }
        const lastPhone = window.localStorage.getItem(STORAGE_LAST_NUMBER_KEY);
        if (lastPhone) {
          setPhoneInput(lastPhone);
        }
        const savedGroup = window.localStorage.getItem(STORAGE_GROUP_LINK_KEY);
        if (savedGroup) {
          setGroupLink(savedGroup);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const persistCustomContacts = (next: BriefingContact[]) => {
    setCustomContacts(next);
    try {
      window.localStorage.setItem(STORAGE_CONTACTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handlePhoneChange = (val: string) => {
    setPhoneInput(val);
    try {
      window.localStorage.setItem(STORAGE_LAST_NUMBER_KEY, val);
    } catch {
      // Ignore storage errors
    }
  };

  const handleGroupLinkChange = (val: string) => {
    setGroupLink(val);
    try {
      window.localStorage.setItem(STORAGE_GROUP_LINK_KEY, val);
    } catch {
      // Ignore storage errors
    }
  };

  const trimmedGroupLink = groupLink.trim();
  const hasValidGroupLink =
    trimmedGroupLink.startsWith("https://chat.whatsapp.com/") ||
    trimmedGroupLink.startsWith("https://wa.me/");

  const handleCopyAndOpenGroup = async () => {
    if (!hasValidGroupLink) return;
    try {
      await navigator.clipboard.writeText(messageText);
      setGroupOpened(true);
      setTimeout(() => setGroupOpened(false), 3000);
    } catch {
      // Clipboard may fail on non-HTTPS localhost; still open group
    }
    window.open(trimmedGroupLink, "_blank", "noopener,noreferrer");
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedPhone = newPhone.trim();
    if (!trimmedName || !trimmedPhone) return;

    const added: BriefingContact = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      phone: trimmedPhone,
      source: "custom",
    };

    persistCustomContacts([...customContacts, added]);
    handlePhoneChange(trimmedPhone);
    setNewName("");
    setNewPhone("");
    setShowAddForm(false);
  };

  const handleRemoveCustomContact = (id: string) => {
    persistCustomContacts(customContacts.filter((c) => c.id !== id));
  };

  const allContacts = useMemo(() => {
    const seen = new Set<string>();
    const list: BriefingContact[] = [];
    for (const c of [...customContacts, ...teamContacts]) {
      const key = normalizeWhatsAppDigits(c.phone);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(c);
    }
    return list;
  }, [customContacts, teamContacts]);

  const normalizedTarget = normalizeWhatsAppDigits(phoneInput);
  const whatsappHref = normalizedTarget
    ? `https://wa.me/${normalizedTarget}?text=${encodeURIComponent(messageText)}`
    : `https://wa.me/?text=${encodeURIComponent(messageText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const tomorrowCount = useMemo(
    () => visits.filter((v) => toIstDateKey(v.scheduled_for) === tomorrowKey).length,
    [visits, tomorrowKey]
  );

  const todayCount = useMemo(
    () => visits.filter((v) => toIstDateKey(v.scheduled_for) === todayKey).length,
    [visits, todayKey]
  );

  return (
    <Card className="border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/30">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="success">
                <MessageCircle className="h-3 w-3" />
                1-Tap WhatsApp Briefing ($0)
              </Badge>
              <span className="text-xs font-medium text-slate-500">
                Tomorrow: {tomorrowCount} visit{tomorrowCount === 1 ? "" : "s"} &bull; Today:{" "}
                {todayCount} visit{todayCount === 1 ? "" : "s"}
              </span>
            </div>
            <CardTitle className="mt-2 flex items-center gap-2 text-lg">
              <CalendarClock className="h-5 w-5 text-emerald-700" />
              Next-Day Work &amp; Site Visit Briefing
            </CardTitle>
            <CardDescription>
              Pick a contact or type any WhatsApp number, review or edit the schedule below, and send in 1 tap.
            </CardDescription>
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1">
            {(
              [
                { id: "tomorrow", label: `Tomorrow (${tomorrowCount})` },
                { id: "today", label: `Today (${todayCount})` },
                { id: "upcoming", label: `Upcoming (${visits.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setScope(tab.id);
                  setEditedMessage(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  scope === tab.id
                    ? "bg-[#0F172A] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Editable Recipient Number + Contact List */}
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="wa-recipient-phone"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Send To WhatsApp Number (Editable)
            </label>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#9A7B4F]" />
              {showAddForm ? "Close" : "Add Contact"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              id="wa-recipient-phone"
              type="tel"
              value={phoneInput}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="e.g. 9876543210 or +91 9876543210 (leave blank to pick in WhatsApp)"
              className="min-w-[260px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            {phoneInput && (
              <button
                type="button"
                onClick={() => handlePhoneChange("")}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50"
              >
                Clear
              </button>
            )}
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddContact}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name (e.g. My Personal, Driver, Agent)"
                className="min-w-[160px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                required
              />
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone (e.g. 9876543210)"
                className="min-w-[140px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#9A7B4F] focus:outline-none"
                required
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Save
              </button>
            </form>
          )}

          {/* Quick Contact List Pills */}
          {allContacts.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="mr-1 text-[11px] font-medium text-slate-400">
                Contact List:
              </span>
              {allContacts.map((c) => {
                const isSelected =
                  normalizedTarget !== "" &&
                  normalizedTarget === normalizeWhatsAppDigits(c.phone);
                return (
                  <div
                    key={c.id}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50 font-semibold text-emerald-900"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handlePhoneChange(c.phone)}
                      className="text-left"
                    >
                      {c.name} ({c.phone})
                    </button>
                    {c.source === "custom" && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomContact(c.id)}
                        title={`Remove ${c.name}`}
                        className="ml-0.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {/* Saved WhatsApp Group Link */}
          <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="wa-group-link"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                <Users className="h-3.5 w-3.5 text-emerald-700" />
                Saved WhatsApp Group Link (Optional)
              </label>
              {groupLink && (
                <button
                  type="button"
                  onClick={() => handleGroupLinkChange("")}
                  className="text-xs font-medium text-slate-400 hover:text-red-600"
                >
                  Remove Group Link
                </button>
              )}
            </div>
            <input
              id="wa-group-link"
              type="url"
              value={groupLink}
              onChange={(e) => handleGroupLinkChange(e.target.value)}
              placeholder="Paste your WhatsApp group invite link (https://chat.whatsapp.com/...)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
            {trimmedGroupLink && !hasValidGroupLink && (
              <p className="text-[11px] text-amber-700">
                Enter a valid WhatsApp group link starting with https://chat.whatsapp.com/
              </p>
            )}
          </div>
        </div>

        {/* Editable Briefing Preview */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="wa-briefing-message"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              WhatsApp Message Preview (Editable)
            </label>
            <button
              type="button"
              onClick={() => setEditedMessage(null)}
              className="text-xs font-medium text-[#9A7B4F] hover:underline"
            >
              Reset to Live Data
            </button>
          </div>
          <textarea
            id="wa-briefing-message"
            rows={8}
            value={messageText}
            onChange={(e) => setEditedMessage(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {normalizedTarget
              ? `Ready to open WhatsApp chat for +${normalizedTarget}`
              : "No number entered — WhatsApp will let you pick any contact or group."}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Text
                </>
              )}
            </button>
            {hasValidGroupLink && (
              <button
                type="button"
                onClick={handleCopyAndOpenGroup}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#9A7B4F]" />
                {groupOpened ? "Copied! Paste in Group" : "Copy & Open Group"}
              </button>
            )}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              1-Tap Send on WhatsApp
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
