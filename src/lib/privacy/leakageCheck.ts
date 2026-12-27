export interface LeakageFlag {
  type: "phone_number" | "email_address" | "whatsapp_link" | "social_or_external_link";
  field: string;
  match: string;
}

const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
const WHATSAPP_REGEX = /(?:wa\.me\/\S+|whatsapp\.com\/\S+|\bwhatsapp\b)/gi;
const SOCIAL_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|t\.me|telegram\.me|linkedin\.com|twitter\.com|x\.com)\/\S+/gi;

export function detectContactLeakage(
  fields: Record<string, string | undefined | null>
): LeakageFlag[] {
  const flags: LeakageFlag[] = [];

  for (const [field, raw] of Object.entries(fields)) {
    if (!raw) continue;

    const phoneMatches = raw.match(PHONE_REGEX) ?? [];
    for (const m of phoneMatches) {
      const digits = m.replace(/\D/g, "");
      if (digits.length >= 8 && digits.length <= 15) {
        flags.push({ type: "phone_number", field, match: m.trim() });
      }
    }

    const emailMatches = raw.match(EMAIL_REGEX) ?? [];
    for (const m of emailMatches) {
      flags.push({ type: "email_address", field, match: m.trim() });
    }

    const waMatches = raw.match(WHATSAPP_REGEX) ?? [];
    for (const m of waMatches) {
      flags.push({ type: "whatsapp_link", field, match: m.trim() });
    }

    const socialMatches = raw.match(SOCIAL_URL_REGEX) ?? [];
    for (const m of socialMatches) {
      flags.push({ type: "social_or_external_link", field, match: m.trim() });
    }
  }

  return flags;
}
