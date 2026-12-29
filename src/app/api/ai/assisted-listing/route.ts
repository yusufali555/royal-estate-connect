import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { sanitizePropertyText } from "@/lib/privacy/leakageCheck";
import { isLikelyFakePhone } from "@/lib/ai/concierge";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { isValidImageMagicBytes } from "@/lib/security/fileValidation";

const ALLOWED_CATEGORIES = new Set([
  "flat",
  "house",
  "villa",
  "shop",
  "office",
  "commercial",
  "plot",
  "land",
]);

function lastTenDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit({
    key: `assisted_listing:${clientIp}`,
    limit: 3,
    windowMs: 10 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes before submitting again." },
      { status: 429 }
    );
  }

  const supabase = await createClient();
  const adminClient = tryCreateAdminClient();
  const db = adminClient ?? supabase;

  if (!db) {
    return NextResponse.json(
      { error: "Database service is not configured." },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form submission." },
      { status: 400 }
    );
  }

  const websiteTrap = String(formData.get("website") || "").trim();
  if (websiteTrap) {
    return NextResponse.json({
      publicListingId: "REX-QUEUED",
      reply: "Thank you! Your submission has been received.",
    });
  }

  const listerTypeRaw = String(formData.get("listerType") || "owner");
  const listerType =
    listerTypeRaw === "broker_referrer" ? "broker_referrer" : "owner";
  const commissionEligible = listerType === "broker_referrer";

  const intentRaw = String(formData.get("intent") || "sale");
  const intent = intentRaw === "rent" ? "rent" : "sale";

  const categoryRaw = String(formData.get("category") || "flat").toLowerCase();
  const category = ALLOWED_CATEGORIES.has(categoryRaw) ? categoryRaw : "flat";

  const locality = String(formData.get("locality") || "").trim();
  const city = String(formData.get("city") || "Ahmedabad").trim() || "Ahmedabad";
  const state = String(formData.get("state") || "Gujarat").trim() || "Gujarat";
  const askingPrice = Number(formData.get("askingPrice") || 0);
  const details = String(formData.get("details") || "").trim();
  const ownerName = String(formData.get("ownerName") || "").trim();
  const ownerMobile = String(formData.get("ownerMobile") || "").trim();
  const lang = String(formData.get("lang") || "en");

  if (!locality || !ownerName || ownerMobile.replace(/\D/g, "").length < 8) {
    return NextResponse.json(
      { error: "Please enter locality, your name, and a valid mobile number." },
      { status: 400 }
    );
  }

  if (isLikelyFakePhone(ownerMobile)) {
    return NextResponse.json(
      { error: "Please enter a valid active mobile number." },
      { status: 400 }
    );
  }

  if (!Number.isFinite(askingPrice) || askingPrice < 1000) {
    return NextResponse.json(
      { error: "Please enter a valid expected price (minimum ₹1,000)." },
      { status: 400 }
    );
  }

  // Resolve actor user ID:
  // 1) Signed-in user, 2) Existing profile matching mobile (preserves broker attribution),
  // 3) Admin / REX Assisted Desk profile so non-tech guests can still submit without signing up.
  let actorUserId: string | null = null;
  let matchedByPhone = false;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.id) {
      actorUserId = user.id;
    }
  }

  if (!actorUserId && adminClient) {
    const tail = lastTenDigits(ownerMobile);
    if (tail.length >= 8) {
      const { data: matchedProfile } = await adminClient
        .from("profiles")
        .select("id")
        .ilike("phone", `%${tail}`)
        .limit(1)
        .maybeSingle();

      if (matchedProfile?.id) {
        actorUserId = matchedProfile.id;
        matchedByPhone = true;
      }
    }

    if (!actorUserId) {
      const { data: deskAdmin } = await adminClient
        .from("profiles")
        .select("id")
        .in("role", ["super_admin", "admin"])
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (deskAdmin?.id) {
        actorUserId = deskAdmin.id;
      }
    }
  }

  if (!actorUserId) {
    return NextResponse.json(
      { error: "Please sign in or try again shortly." },
      { status: 401 }
    );
  }

  const rawTitle = `${category.toUpperCase()} for ${intent === "rent" ? "Rent" : "Sale"} in ${locality}`;
  const rawDescription =
    details.length >= 15
      ? details
      : `${category.toUpperCase()} available for ${intent === "rent" ? "rent" : "sale"} in ${locality}, ${city}. Submitted via REX AI Assisted Desk for verification.`;

  const sanitized = sanitizePropertyText({
    title: rawTitle,
    description: rawDescription,
    meta: {
      category,
      intent,
      city,
      locality,
    },
  });

  // Always queue REX AI assisted submissions for Admin Approval
  const { data: property, error: propError } = await db
    .from("properties")
    .insert({
      category,
      intent,
      title: sanitized.title,
      description: sanitized.description,
      asking_price: askingPrice,
      is_negotiable: true,
      country: "India",
      state,
      city,
      locality,
      status: "submitted",
      is_verified: false,
      published_at: null,
      created_by: actorUserId,
      updated_by: actorUserId,
    })
    .select("id, public_listing_id")
    .single();

  if (propError || !property) {
    return NextResponse.json(
      { error: propError?.message || "Could not create property draft." },
      { status: 400 }
    );
  }

  const relationshipLabel =
    listerType === "broker_referrer"
      ? "Broker / Referrer via REX AI (Commission Eligible)"
      : "Property Owner via REX AI (No Commission)";

  await db.from("property_private_details").insert({
    property_id: property.id,
    lister_type: listerType,
    commission_eligible: commissionEligible,
    owner_legal_name: ownerName,
    owner_mobile: ownerMobile,
    relationship_to_property: relationshipLabel,
    ownership_authorization: true,
    submitted_by: actorUserId,
  });

  // Upload up to 5 photos to property-public-media (pending Admin approval)
  const rawPhotos = formData
    .getAll("photos")
    .filter((item): item is File => item instanceof File && item.size > 0)
    .slice(0, 5);

  let uploadedCount = 0;
  for (let i = 0; i < rawPhotos.length; i += 1) {
    const file = rawPhotos[i];
    if (!file.type.startsWith("image/") || file.size > 6 * 1024 * 1024) {
      continue;
    }
    const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "");
    const storagePath = `rex-assisted/${property.id}/${Date.now()}-${i}.${ext || "jpg"}`;
    const arrayBuffer = await file.arrayBuffer();
    if (!isValidImageMagicBytes(arrayBuffer)) {
      continue;
    }

    const { error: uploadErr } = await db.storage
      .from("property-public-media")
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (!uploadErr) {
      const {
        data: { publicUrl },
      } = db.storage.from("property-public-media").getPublicUrl(storagePath);

      await db.from("property_media").insert({
        property_id: property.id,
        media_type: "photo",
        storage_path: storagePath,
        public_url: publicUrl,
        is_watermarked: false,
        sort_order: i,
        is_approved: false,
        uploaded_by: actorUserId,
      });
      uploadedCount += 1;
    }
  }

  const adminNote = [
    "Submitted via REX AI Assisted Listing",
    `Lister: ${listerType === "broker_referrer" ? "Broker/Referrer" : "Owner"} (${ownerName} - ${ownerMobile})`,
    matchedByPhone ? "Auto-matched to registered profile by mobile" : "Guest/Unregistered submission",
    `Photos uploaded: ${uploadedCount}`,
  ].join(" | ");

  const { data: submission } = await db
    .from("property_submissions")
    .insert({
      property_id: property.id,
      submitted_by: actorUserId,
      status: "submitted",
      leakage_flags: sanitized.removedFlags,
      admin_notes: adminNote,
    })
    .select("submission_code")
    .single();

  await db.from("enquiries").insert({
    property_id: property.id,
    user_id: actorUserId,
    visitor_name: ownerName,
    visitor_phone: ownerMobile,
    message: `[REX AI Assisted Listing] ${property.public_listing_id} | ${listerType} | ${rawTitle} | ₹${askingPrice}`,
    status: "new",
  });

  await db.from("audit_logs").insert({
    actor_id: actorUserId,
    action: "rex_assisted_property_submitted",
    entity_type: "properties",
    entity_id: property.id,
    metadata: {
      public_listing_id: property.public_listing_id,
      lister_type: listerType,
      commission_eligible: commissionEligible,
      matched_by_phone: matchedByPhone,
      photos_uploaded: uploadedCount,
    },
  });

  const reply =
    lang === "hi"
      ? `धन्यवाद ${ownerName}! आपकी प्रॉपर्टी (${property.public_listing_id}) और ${uploadedCount} फोटो एडमिन अप्रूवल के लिए सेव हो गए हैं। हमारी टीम जल्द ही कॉल करके इसे लाइव करेगी।`
      : lang === "gu"
        ? `આભાર ${ownerName}! તમારી પ્રોપર્ટી (${property.public_listing_id}) અને ${uploadedCount} ફોટા એડમિન અપ્રૂવલ માટે સેવ થઈ ગયા છે. અમારી ટીમ ટૂંક સમયમાં કોલ કરીને લાઈવ કરશે.`
        : lang === "hinglish"
          ? `Thank you ${ownerName}! Aapki property (${property.public_listing_id}) aur ${uploadedCount} photo(s) Admin approval ke liye save ho gayi hain. Hamari team jaldi call karke live kar degi.`
          : `Thank you ${ownerName}! Your property (${property.public_listing_id}) with ${uploadedCount} photo(s) is saved for Admin approval. Our team will verify and publish it shortly.`;

  return NextResponse.json({
    propertyId: property.id,
    publicListingId: property.public_listing_id,
    submissionCode: submission?.submission_code ?? "SUBMITTED",
    photosUploaded: uploadedCount,
    listerType,
    reply,
  });
}
