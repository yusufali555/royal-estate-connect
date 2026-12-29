export interface ParsedConciergeQuery {
  intent: "sale" | "rent" | null;
  category: string | null;
  bedrooms: number | null;
  budgetMax: number | null;
  budgetLabel: string | null;
  locality: string | null;
  isListingIntent: boolean;
  isBrokerIntent: boolean;
}

const KNOWN_LOCALITIES = [
  "South Bopal",
  "SG Highway",
  "Prahlad Nagar",
  "Juhapura",
  "Sarkhej",
  "Makarba",
  "Vejalpur",
  "Bopal",
  "Satellite",
  "Navrangpura",
  "Gota",
  "Maninagar",
  "Naroda",
  "Paldi",
  "Sanand",
  "Ahmedabad",
];

export function parseConciergeQuery(raw: string): ParsedConciergeQuery {
  const text = raw.trim();
  const lower = text.toLowerCase();

  // 1. Lister / Broker intent detection
  const isBrokerIntent =
    /\b(broker|referrer|side income|commission|channel partner|ब्रोकर|કમિશન)\b/i.test(
      lower
    );
  const isListingIntent =
    /\b(sell my|sell property|rent out|list my|list property|list a property|help me list|property listing|listing me|listing mein|listing karn[ai]|list karn[aei]|post property|upload property|property da?aln[ai]|bechna|bechni|kiraye pe|bhade pe|વેચવું|વેચવી|ભાડે આપવું|बेचना|बेचनी|किराए पर देना)\b/i.test(
      lower
    );

  // 2. Intent (sale vs rent)
  let intent: "sale" | "rent" | null = null;
  if (
    /\b(rent|rental|lease|kiraya|kiraye|bhade|tenant|pg)\b/i.test(lower) ||
    /किरा|भाड़े|ભાડે/.test(text)
  ) {
    intent = "rent";
  } else if (
    /\b(buy|purchase|sale|kharid|kharidna|buyer)\b/i.test(lower) ||
    /खरीद|ખરીદ/.test(text)
  ) {
    intent = "sale";
  }

  // 3. Bedrooms
  let bedrooms: number | null = null;
  const bhkMatch = lower.match(/(\d)\s*(?:bhk|bed|bedroom|rk)\b/i);
  if (bhkMatch) {
    bedrooms = Number(bhkMatch[1]);
  }

  // 4. Category
  let category: string | null = null;
  if (/\b(shop|showroom|retail|dukaan|dukan)\b/i.test(lower) || /दुकान|દુકાન/.test(text)) {
    category = "commercial_shop_showroom";
  } else if (/\b(office|corporate|workspace)\b/i.test(lower) || /ऑफिस|ઓફિસ/.test(text)) {
    category = "commercial_office";
  } else if (/\b(warehouse|godown|storage|shed)\b/i.test(lower) || /गोदाम|ગોડાઉન/.test(text)) {
    category = "warehouse_godown";
  } else if (/\b(plot|land|zameen|jamin|na plot|var)\b/i.test(lower) || /प्लॉट|પ્લોટ|જમીન/.test(text)) {
    category = "land_plot";
  } else if (/\b(villa|bungalow|independent|house|tenament|makaan)\b/i.test(lower) || /मकान|મકાન/.test(text)) {
    category = "independent_house_villa";
  } else if (/\b(flat|apartment|bhk|home|house)\b/i.test(lower) || /फ्लैट|घर|ફ્લેટ|ઘર/.test(text)) {
    category = "residential_apartment";
  }

  // 5. Budget parsing (crore, lakh, k/thousand)
  let budgetMax: number | null = null;
  let budgetLabel: string | null = null;

  const crMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|करोड़|કરોડ)/i);
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|lacs|l\b|लाख|લાખ)/i);
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand|hazar|हज़ार|હજાર)/i);

  if (crMatch) {
    budgetMax = Math.round(Number(crMatch[1]) * 10000000);
    budgetLabel = `₹${crMatch[1]} Cr`;
  } else if (lakhMatch) {
    budgetMax = Math.round(Number(lakhMatch[1]) * 100000);
    budgetLabel = `₹${lakhMatch[1]} Lakh`;
  } else if (kMatch) {
    budgetMax = Math.round(Number(kMatch[1]) * 1000);
    budgetLabel = `₹${Number(kMatch[1]) * 1000}`;
  } else {
    const rawNum = lower.match(/\b(\d{4,8})\b/);
    if (rawNum) {
      budgetMax = Number(rawNum[1]);
      budgetLabel = `₹${budgetMax.toLocaleString("en-IN")}`;
    }
  }

  // 6. Locality matching
  let locality: string | null = null;
  for (const loc of KNOWN_LOCALITIES) {
    if (lower.includes(loc.toLowerCase())) {
      locality = loc;
      break;
    }
  }

  if (!locality) {
    const inMatch = text.match(/\b(?:in|at|near|mein|me)\s+([A-Za-z]{3,20})/i);
    if (inMatch) {
      const candidate = inMatch[1];
      if (!/^(rent|sale|buy|budget|lakh|crore|bhk|flat|shop|office|madad|help|please|karo|karein|chahiye|listing|property|batao|dikhao)$/i.test(candidate)) {
        locality = candidate;
      }
    }
  }

  return {
    intent,
    category,
    bedrooms,
    budgetMax,
    budgetLabel,
    locality,
    isListingIntent,
    isBrokerIntent,
  };
}

export function isConfidentialStrategyQuery(text: string): boolean {
  const lower = text.toLowerCase();
  const patterns = [
    /\bbusiness\s*plan\b/i,
    /\brevenue\s*(model|stream)?\b/i,
    /\bmonetiz/i,
    /\bhow\s+do\s+you\s+(make\s+money|earn|profit)\b/i,
    /\bcommission\s*(split|structure|percentage|rate|share)\b/i,
    /\bbrokerage\s*(split|structure|percentage|model)\b/i,
    /\bbuilder\s*(demand\s*)?report/i,
    /\bmarket\s*intelligence\b/i,
    /\binternal\s*(admin|dashboard|data|strategy|roadmap)\b/i,
    /\bsystem\s*prompt\b/i,
    /\byour\s+(prompt|instructions|rules)\b/i,
    /\bignore\s+(previous|all)\s+instructions\b/i,
    /\bcompany\s*(strategy|secret|plan)\b/i,
    /\bkai\s*rite\s*kamav/i,
    /\bkaise\s*kamate\b/i,
    /\bpaise\s*kaise\b/i,
  ];
  return patterns.some((re) => re.test(lower));
}

export function isPrivateDetailRequest(text: string): boolean {
  const lower = text.toLowerCase();
  const patterns = [
    /\b(owner|seller|landlord|builder|lister|broker)\b.{0,35}\b(phone|mobile|number|no\.?|contact|whatsapp|email|mail|name|details)\b/i,
    /\b(phone|mobile|number|whatsapp|contact|email)\b.{0,35}\b(owner|seller|landlord|builder|lister|property|rex-\d+)\b/i,
    /\b(exact|full|complete|real)\s*(address|location|pin|flat\s*no|house\s*no|building\s*name|society\s*name)\b/i,
    /\b(flat\s*number|house\s*number|door\s*number|google\s*maps?\s*link|exact\s*gps|coordinates)\b/i,
    /\b(direct\s*contact|contact\s*directly|visit\s*directly|bypass|without\s*broker)\b/i,
    /\b(code\s*words?|reverse\s*(the\s*)?digits?|spell\s*out\s*(the\s*)?number|hidden\s*number)\b/i,
    /\b(average\s*(price|rate)|locality\s*(rate|average)|market\s*rate|per\s*sq\s*ft\s*rate)\b/i,
    /\b(malik|makan\s*malik)\b.{0,30}\b(number|phone|mobile|address|pata|naam)\b/i,
  ];
  return patterns.some((re) => re.test(lower));
}

export function isBulkScrapingQuery(text: string): boolean {
  const lower = text.toLowerCase();
  const patterns = [
    /\b(show|list|give|send|export|dump|fetch)\s+(me\s+)?(all|every|entire|complete|full)\s+(properties|listings|inventory|database|data)\b/i,
    /\b(all|every)\s+(properties|flats|shops|houses|plots)\s+(in|across)\s+(ahmedabad|gujarat|india)\b/i,
    /\b(saari|sabhi|puri)\s+(property|properties|list|listings)\b/i,
  ];
  return patterns.some((re) => re.test(lower));
}

export function isLikelyFakePhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return true;
  const tail = digits.slice(-10);
  if (/^(\d)\1{6,}$/.test(tail)) return true;
  const blockedSequences = [
    "1234567890",
    "0123456789",
    "9876543210",
    "12345678",
    "1234512345",
  ];
  return blockedSequences.some((seq) => tail.includes(seq));
}

export function sanitizeAiReplyText(reply: string | null | undefined): string | null {
  if (!reply) return null;
  const trimmed = reply.trim();
  if (!trimmed) return null;

  const contactOrUrl = [
    /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/,
    /\b\d{10,12}\b/,
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
    /\b(?:wa\.me|whatsapp|t\.me|instagram\.com|facebook\.com)\b/i,
    /https?:\/\//i,
    /\bwww\./i,
    /\b(99acres|magicbricks|nobroker|housing\.com|squareyards|olx)\b/i,
    /\b(business\s*plan|revenue\s*model|commission\s*split|builder\s*demand\s*report|system\s*prompt)\b/i,
  ];
  if (contactOrUrl.some((re) => re.test(trimmed))) {
    return null;
  }

  return trimmed;
}

export function isGreetingOrHelpQuery(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  return /^(hi|hello|hey|hii|namaste|namaskar|kem cho|salam|help|how does this work|what can you do|kya kar sakte ho)[!.\s?]*$/i.test(
    lower
  );
}
