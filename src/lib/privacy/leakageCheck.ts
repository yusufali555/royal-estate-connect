export interface LeakageFlag {
  type: "phone_number" | "email_address" | "whatsapp_link" | "social_or_external_link";
  field: string;
  match: string;
}

const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g;
const DISGUISED_PHONE_REGEX = /(?:\+?\d[\s*\/_|•~.\-()]*){8,15}/g;
const SPELLED_DIGITS_REGEX =
  /\b(?:(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)[\s,.*\/\-_|]*){8,15}\b/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
const DISGUISED_EMAIL_REGEX =
  /[a-zA-Z0-9._%+-]+\s*(?:\[at\]|\(at\)|\{at\}|\bat\b)\s*[a-zA-Z0-9.-]+\s*(?:\[dot\]|\(dot\)|\{dot\}|\bdot\b)\s*[a-zA-Z]{2,}/gi;
const WHATSAPP_REGEX = /(?:wa\.me\/\S+|whatsapp\.com\/\S+|\bwhatsapp\b|\bwp\b\s*(?:me|no|num))/gi;
const SOCIAL_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|t\.me|telegram\.me|linkedin\.com|twitter\.com|x\.com)\/\S+/gi;
const SOCIAL_HANDLE_REGEX =
  /\b(?:insta(?:gram)?|telegram|tg|dm\s+me)\s*[:@-]?\s*@[a-zA-Z0-9._]{3,}/gi;

const CURRENCY_MASK_REGEX = /(?:₹|rs\.?|inr)\s*\d[\d,]*(?:\.\d+)?/gi;
const INDIAN_COMMA_AMOUNT_REGEX = /\b\d{1,3}(?:,\d{2}){1,3},\d{3}\b/g;

function normalizeUnicodeDigits(input: string): string {
  // Strip emoji keycap combining marks (U+FE0F, U+20E3) so 9️⃣ becomes 9
  let out = input.replace(/[\uFE0F\u20E3]/g, "");
  // Convert Hindi/Devanagari digits (०-९) & Gujarati digits (૦-૯) to ASCII 0-9
  out = out.replace(/[\u0966-\u096F]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x0966 + 48)
  );
  out = out.replace(/[\u0AE6-\u0AEF]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x0AE6 + 48)
  );
  return out;
}

export function detectContactLeakage(
  fields: Record<string, string | undefined | null>
): LeakageFlag[] {
  const flags: LeakageFlag[] = [];
  const seen = new Set<string>();

  const pushFlag = (type: LeakageFlag["type"], field: string, match: string) => {
    const clean = match.trim();
    if (!clean) return;
    const key = `${type}::${field}::${clean}`;
    if (seen.has(key)) return;
    seen.add(key);
    flags.push({ type, field, match: clean });
  };

  for (const [field, raw] of Object.entries(fields)) {
    if (!raw) continue;

    const normalized = normalizeUnicodeDigits(raw);
    const phoneSafeText = normalized
      .replace(CURRENCY_MASK_REGEX, " ")
      .replace(INDIAN_COMMA_AMOUNT_REGEX, " ");

    const phoneMatches = phoneSafeText.match(PHONE_REGEX) ?? [];
    for (const m of phoneMatches) {
      const digits = m.replace(/\D/g, "");
      if (digits.length >= 8 && digits.length <= 15) {
        pushFlag("phone_number", field, m);
      }
    }

    const disguisedPhoneMatches = phoneSafeText.match(DISGUISED_PHONE_REGEX) ?? [];
    for (const m of disguisedPhoneMatches) {
      const digits = m.replace(/\D/g, "");
      if (digits.length >= 8 && digits.length <= 15) {
        pushFlag("phone_number", field, m);
      }
    }

    const spelledMatches = normalized.match(SPELLED_DIGITS_REGEX) ?? [];
    for (const m of spelledMatches) {
      pushFlag("phone_number", field, m);
    }

    const emailMatches = normalized.match(EMAIL_REGEX) ?? [];
    for (const m of emailMatches) {
      pushFlag("email_address", field, m);
    }

    const disguisedEmailMatches = normalized.match(DISGUISED_EMAIL_REGEX) ?? [];
    for (const m of disguisedEmailMatches) {
      pushFlag("email_address", field, m);
    }

    const waMatches = normalized.match(WHATSAPP_REGEX) ?? [];
    for (const m of waMatches) {
      pushFlag("whatsapp_link", field, m);
    }

    const socialMatches = normalized.match(SOCIAL_URL_REGEX) ?? [];
    for (const m of socialMatches) {
      pushFlag("social_or_external_link", field, m);
    }

    const handleMatches = normalized.match(SOCIAL_HANDLE_REGEX) ?? [];
    for (const m of handleMatches) {
      pushFlag("social_or_external_link", field, m);
    }
  }

  return flags;
}
