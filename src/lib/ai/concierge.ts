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
    /\b(sell my|rent out|list my|upload property|bechna hai|kiraye pe dena|વેચવું|ભાડે આપવું|बेचना)\b/i.test(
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
  } else if (/\b(villa|bungalow|independent|house|tenament|makaan)\b/i.test(lower)) {
    category = "independent_house_villa";
  } else if (/\b(flat|apartment|bhk|home|house)\b/i.test(lower) || /फ्लैट|ફ્લેટ|ઘર/.test(text)) {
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
      if (!/^(rent|sale|buy|budget|lakh|crore|bhk|flat|shop|office)$/i.test(candidate)) {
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
