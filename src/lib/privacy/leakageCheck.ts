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

export interface SanitizeFallbackMeta {
  category: string;
  intent: "sale" | "rent";
  city: string;
  locality: string;
  bedrooms?: number | null;
  carpetAreaSqft?: number | null;
  plotAreaSqYd?: number | null;
}

function stripContactPhrases(input: string, flags: LeakageFlag[]): string {
  let out = normalizeUnicodeDigits(input);

  for (const f of flags) {
    if (f.match) {
      out = out.split(f.match).join(" ");
    }
  }

  // Strip dangling contact lead-in phrases left behind after removing the number/link
  out = out
    .replace(
      /\b(?:call|contact|whatsapp|ping|reach|mob(?:ile)?|phone|ph|wp|dm)\s*(?:me|us|on|at|:|-)*\s*(?=[.,;!?]|\s|$)/gi,
      " "
    )
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;!?])/g, "$1")
    .replace(/^[.,;:\-\s]+|[.,;:\-\s]+$/g, "")
    .trim();

  return out;
}

/**
 * Automatically strips detected phone numbers, emails, WhatsApp/social links
 * from title & description, and falls back to a clean system-generated
 * summary from property specs so listings stay live instead of being rejected.
 */
export function sanitizePropertyText(input: {
  title: string;
  description: string;
  meta: SanitizeFallbackMeta;
}): {
  title: string;
  description: string;
  wasSanitized: boolean;
  removedFlags: LeakageFlag[];
} {
  const flags = detectContactLeakage({
    title: input.title,
    description: input.description,
  });

  if (flags.length === 0) {
    return {
      title: input.title.trim(),
      description: input.description.trim(),
      wasSanitized: false,
      removedFlags: [],
    };
  }

  const titleFlags = flags.filter((f) => f.field === "title");
  const descFlags = flags.filter((f) => f.field === "description");

  const catLabel = input.meta.category
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const bhkPrefix =
    input.meta.bedrooms && input.meta.bedrooms > 0
      ? `${input.meta.bedrooms} BHK `
      : "";
  const intentLabel = input.meta.intent === "rent" ? "Rent" : "Sale";
  const areaLabel = input.meta.carpetAreaSqft
    ? ` (${input.meta.carpetAreaSqft} sq.ft.)`
    : input.meta.plotAreaSqYd
      ? ` (${input.meta.plotAreaSqYd} sq.yd.)`
      : "";

  let nextTitle =
    titleFlags.length > 0
      ? stripContactPhrases(input.title, titleFlags)
      : input.title.trim();

  if (nextTitle.length < 5) {
    nextTitle = `${bhkPrefix}${catLabel} for ${intentLabel} in ${input.meta.locality}`;
  }

  let nextDesc =
    descFlags.length > 0
      ? stripContactPhrases(input.description, descFlags)
      : input.description.trim();

  if (nextDesc.length < 20) {
    nextDesc = `${bhkPrefix}${catLabel} available for ${intentLabel.toLowerCase()} in ${input.meta.locality}, ${input.meta.city}${areaLabel}. All enquiries and site visits are coordinated through Royal Estate Connect.`;
  } else if (descFlags.length > 0) {
    nextDesc = `${nextDesc}. Enquiries and site visits are coordinated through Royal Estate Connect.`;
  }

  return {
    title: nextTitle,
    description: nextDesc,
    wasSanitized: true,
    removedFlags: flags,
  };
}

/**
 * Whole-form helper: scans and strips any phone numbers, emails, WhatsApp,
 * or social handles from any public text field (availability, age, amenities, notes, etc.).
 */
export function sanitizePublicField(
  fieldName: string,
  value: string | null | undefined,
  fallback = ""
): {
  value: string;
  flags: LeakageFlag[];
} {
  const trimmed = (value || "").trim();
  if (!trimmed) {
    return { value: fallback, flags: [] };
  }
  const flags = detectContactLeakage({ [fieldName]: trimmed });
  if (flags.length === 0) {
    return { value: trimmed, flags: [] };
  }
  const cleaned = stripContactPhrases(trimmed, flags);
  return {
    value: cleaned || fallback,
    flags,
  };
}
