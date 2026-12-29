import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  sanitizePropertyText,
  sanitizePublicField,
  type LeakageFlag,
} from "@/lib/privacy/leakageCheck";
import { toApproxCoordinate } from "@/lib/privacy/sanitize";

interface SubmitBody {
  category: string;
  intent: "sale" | "rent";
  title: string;
  description: string;
  askingPrice: number;
  isNegotiable: boolean;
  bedrooms?: number | null;
  bathrooms?: number | null;
  balconies?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  plotAreaSqYd?: number | null;
  furnishing?: string;
  floorNumber?: number | null;
  totalFloors?: number | null;
  parkingSpaces?: number;
  ageOfProperty?: string;
  availability?: string;
  country?: string;
  state: string;
  city: string;
  locality: string;
  fullAddress?: string;
  googleMapsLink?: string;
  amenities?: string[];
  listerType?: "owner" | "broker_referrer";
  ownerLegalName?: string;
  ownerMobile?: string;
  ownerEmail?: string;
  media?: {
    storagePath: string;
    publicUrl: string;
    isWatermarked: boolean;
    mediaType?: string;
  }[];
  photoFlags?: LeakageFlag[];
}

function extractCoordsFromGoogleMapsUrl(
  url?: string
): { lat: number | null; lng: number | null } {
  if (!url) return { lat: null, lng: null };
  const match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!match) return { lat: null, lng: null };
  return {
    lat: Number(match[1]),
    lng: Number(match[2]),
  };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: SubmitBody;
  try {
    body = (await request.json()) as SubmitBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const cleanLocality = (body.locality || "")
    .trim()
    .replace(/[^a-zA-Z\s-]/g, "")
    .slice(0, 20)
    .trim();

  if (
    !body.title ||
    body.title.trim().length < 5 ||
    !body.description ||
    body.description.trim().length < 15 ||
    !body.askingPrice ||
    body.askingPrice <= 0 ||
    !body.state?.trim() ||
    !body.city?.trim() ||
    !cleanLocality
  ) {
    return NextResponse.json(
      { error: "Please complete property title, description, price, and locality (letters only, max 20 chars)." },
      { status: 400 }
    );
  }

  if (!body.fullAddress?.trim() || body.fullAddress.trim().length < 5) {
    return NextResponse.json(
      { error: "Private full exact address is compulsory." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.media) || body.media.length === 0) {
    return NextResponse.json(
      { error: "At least 1 property photograph is compulsory." },
      { status: 400 }
    );
  }

  const listerType =
    body.listerType === "broker_referrer" ? "broker_referrer" : "owner";
  const commissionEligible = listerType === "broker_referrer";
  const relationshipLabel =
    listerType === "broker_referrer"
      ? "Broker / Referrer (Commission Eligible)"
      : "Property Owner (No Commission)";

  const cleanState = sanitizePublicField("state", body.state, "Gujarat");
  const cleanCity = sanitizePublicField("city", body.city, "Ahmedabad");
  const cleanAge = sanitizePublicField("age_of_property", body.ageOfProperty, "");
  const cleanAvailability = sanitizePublicField(
    "availability",
    body.availability,
    "Ready to Move"
  );
  const cleanCountry = sanitizePublicField("country", body.country, "India");
  const cleanAmenities = (body.amenities ?? [])
    .map((a, idx) => sanitizePublicField(`amenity_${idx}`, a, ""))
    .filter((res) => res.value.length > 0);
  const extraFieldFlags: LeakageFlag[] = [
    ...cleanState.flags,
    ...cleanCity.flags,
    ...cleanAge.flags,
    ...cleanAvailability.flags,
    ...cleanCountry.flags,
    ...(body.amenities ?? []).flatMap(
      (a, idx) => sanitizePublicField(`amenity_${idx}`, a, "").flags
    ),
  ];

  const sanitizedText = sanitizePropertyText({
    title: body.title,
    description: body.description,
    meta: {
      category: body.category,
      intent: body.intent,
      city: cleanCity.value,
      locality: cleanLocality,
      bedrooms: body.bedrooms ?? null,
      carpetAreaSqft: body.carpetAreaSqft ?? null,
      plotAreaSqYd: body.plotAreaSqYd ?? null,
    },
  });

  const safePhotoFlags: LeakageFlag[] = Array.isArray(body.photoFlags)
    ? body.photoFlags
        .filter(
          (f) =>
            f &&
            typeof f.type === "string" &&
            typeof f.field === "string" &&
            typeof f.match === "string"
        )
        .slice(0, 20)
    : [];

  const leakageFlags = [
    ...sanitizedText.removedFlags,
    ...extraFieldFlags,
    ...safePhotoFlags,
  ];

  // Auto-publish unless a PHOTO was flagged (text contact info is auto-cleaned above)
  const isCleanForAutoPublish =
    safePhotoFlags.length === 0 && Number(body.askingPrice) >= 1000;
  const initialStatus = isCleanForAutoPublish ? "published" : "submitted";
  const publishedAt = isCleanForAutoPublish ? new Date().toISOString() : null;

  // Soft duplicate check (Admin-only note, NEVER blocks auto-publish for nearby properties)
  let softDuplicateNote: string | null = null;
  const { data: sameUserMatch } = await supabase
    .from("properties")
    .select("public_listing_id")
    .eq("created_by", user.id)
    .ilike("title", body.title.trim())
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  if (sameUserMatch?.public_listing_id) {
    softDuplicateNote = `Soft Duplicate Note: Same user previously submitted "${body.title.trim()}" (${sameUserMatch.public_listing_id}).`;
  } else if (body.ownerMobile?.trim() && body.fullAddress?.trim()) {
    const { data: sameOwnerAddr } = await supabase
      .from("property_private_details")
      .select("property_id")
      .eq("owner_mobile", body.ownerMobile.trim())
      .ilike("full_address", body.fullAddress.trim())
      .limit(1)
      .maybeSingle();

    if (sameOwnerAddr?.property_id) {
      softDuplicateNote =
        "Soft Duplicate Note: Exact same owner mobile + full address already exists on another submission.";
    }
  }

  const extractedCoords = extractCoordsFromGoogleMapsUrl(body.googleMapsLink);

  const { data: property, error: propError } = await supabase
    .from("properties")
    .insert({
      category: body.category,
      intent: body.intent,
      title: sanitizedText.title,
      description: sanitizedText.description,
      asking_price: body.askingPrice,
      is_negotiable: Boolean(body.isNegotiable),
      bedrooms: body.bedrooms ?? null,
      bathrooms: body.bathrooms ?? null,
      balconies: body.balconies ?? null,
      carpet_area_sqft: body.carpetAreaSqft ?? null,
      built_up_area_sqft: body.builtUpAreaSqft ?? null,
      plot_area_sq_yd: body.plotAreaSqYd ?? null,
      furnishing: body.furnishing || "unfurnished",
      floor_number: body.floorNumber ?? null,
      total_floors: body.totalFloors ?? null,
      parking_spaces: body.parkingSpaces ?? 0,
      age_of_property: cleanAge.value || null,
      availability: cleanAvailability.value || "Ready to Move",
      country: cleanCountry.value || "India",
      state: cleanState.value,
      city: cleanCity.value,
      locality: cleanLocality,
      approx_lat: toApproxCoordinate(extractedCoords.lat),
      approx_lng: toApproxCoordinate(extractedCoords.lng),
      status: initialStatus,
      is_verified: false,
      published_at: publishedAt,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id, public_listing_id")
    .single();

  if (propError || !property) {
    return NextResponse.json(
      { error: propError?.message || "Failed to create property record." },
      { status: 400 }
    );
  }

  const { error: privError } = await supabase.from("property_private_details").insert({
    property_id: property.id,
    lister_type: listerType,
    commission_eligible: commissionEligible,
    owner_legal_name: body.ownerLegalName?.trim() || null,
    owner_mobile: body.ownerMobile?.trim() || null,
    owner_email: body.ownerEmail?.trim() || null,
    relationship_to_property: relationshipLabel,
    ownership_authorization: true,
    full_address: body.fullAddress?.trim() || null,
    google_maps_link: body.googleMapsLink?.trim() || null,
    exact_lat: extractedCoords.lat,
    exact_lng: extractedCoords.lng,
    submitted_by: user.id,
  });

  if (privError) {
    return NextResponse.json(
      { error: `Property saved, but private details failed: ${privError.message}` },
      { status: 400 }
    );
  }

  if (cleanAmenities.length > 0) {
    await supabase.from("property_amenities").insert(
      cleanAmenities.map((amenity) => ({
        property_id: property.id,
        amenity: amenity.value,
      }))
    );
  }

  if (body.media && body.media.length > 0) {
    await supabase.from("property_media").insert(
      body.media.map((m, idx) => ({
        property_id: property.id,
        media_type: m.mediaType || "photo",
        storage_path: m.storagePath,
        public_url: m.publicUrl,
        is_watermarked: m.isWatermarked,
        sort_order: idx,
        is_approved: isCleanForAutoPublish,
        uploaded_by: user.id,
      }))
    );
  }

  const { data: submission } = await supabase
    .from("property_submissions")
    .insert({
      property_id: property.id,
      submitted_by: user.id,
      status: initialStatus,
      leakage_flags: leakageFlags,
      admin_notes: [
        isCleanForAutoPublish
          ? sanitizedText.wasSanitized
            ? "Auto-sanitized contact info from text and auto-published cleanly."
            : "Auto-published (passed automated privacy check). Pending Admin Verified badge."
          : null,
        softDuplicateNote,
      ]
        .filter(Boolean)
        .join(" | ") || null,
    })
    .select("submission_code")
    .single();

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: isCleanForAutoPublish ? "property_auto_published" : "property_submitted",
    entity_type: "properties",
    entity_id: property.id,
    metadata: {
      public_listing_id: property.public_listing_id,
      submission_code: submission?.submission_code ?? null,
      lister_type: listerType,
      commission_eligible: commissionEligible,
      auto_published: isCleanForAutoPublish,
      leakage_flags_count: leakageFlags.length,
    },
  });

  return NextResponse.json({
    propertyId: property.id,
    publicListingId: property.public_listing_id,
    submissionCode: submission?.submission_code ?? "PENDING",
    autoPublished: isCleanForAutoPublish,
    status: initialStatus,
    leakageFlagsCount: leakageFlags.length,
  });
}
