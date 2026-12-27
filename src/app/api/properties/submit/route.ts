import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { detectContactLeakage } from "@/lib/privacy/leakageCheck";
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
  fullAddress: string;
  exactLat?: number | null;
  exactLng?: number | null;
  amenities?: string[];
  ownerLegalName: string;
  ownerMobile: string;
  ownerEmail?: string;
  relationshipToProperty: string;
  ownershipAuthorization: boolean;
  media?: { storagePath: string; publicUrl: string; isWatermarked: boolean; mediaType?: string }[];
  documents?: { storagePath: string; fileName: string; fileSizeBytes: number; documentType: string }[];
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

  if (
    !body.title ||
    body.title.trim().length < 5 ||
    !body.description ||
    body.description.trim().length < 20 ||
    !body.askingPrice ||
    body.askingPrice <= 0 ||
    !body.state?.trim() ||
    !body.city?.trim() ||
    !body.locality?.trim() ||
    !body.fullAddress?.trim() ||
    !body.ownerLegalName?.trim() ||
    !body.ownerMobile?.trim()
  ) {
    return NextResponse.json(
      { error: "Please complete all required property, location, and ownership fields." },
      { status: 400 }
    );
  }

  const leakageFlags = detectContactLeakage({
    title: body.title,
    description: body.description,
  });

  const { data: property, error: propError } = await supabase
    .from("properties")
    .insert({
      category: body.category,
      intent: body.intent,
      title: body.title.trim(),
      description: body.description.trim(),
      asking_price: body.askingPrice,
      is_negotiable: Boolean(body.isNegotiable),
      bedrooms: body.bedrooms ?? null,
      bathrooms: body.bathrooms ?? null,
      balconies: body.balconies ?? null,
      carpet_area_sqft: body.carpetAreaSqft ?? null,
      built_up_area_sqft: body.builtUpAreaSqft ?? null,
      furnishing: body.furnishing || "unfurnished",
      floor_number: body.floorNumber ?? null,
      total_floors: body.totalFloors ?? null,
      parking_spaces: body.parkingSpaces ?? 0,
      age_of_property: body.ageOfProperty?.trim() || null,
      availability: body.availability?.trim() || "Ready to Move",
      country: body.country?.trim() || "India",
      state: body.state.trim(),
      city: body.city.trim(),
      locality: body.locality.trim(),
      approx_lat: toApproxCoordinate(body.exactLat),
      approx_lng: toApproxCoordinate(body.exactLng),
      status: "submitted",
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
    owner_legal_name: body.ownerLegalName.trim(),
    owner_mobile: body.ownerMobile.trim(),
    owner_email: body.ownerEmail?.trim() || null,
    relationship_to_property: body.relationshipToProperty.trim(),
    ownership_authorization: Boolean(body.ownershipAuthorization),
    full_address: body.fullAddress.trim(),
    exact_lat: body.exactLat ?? null,
    exact_lng: body.exactLng ?? null,
    submitted_by: user.id,
  });

  if (privError) {
    return NextResponse.json(
      { error: `Property saved, but private details failed: ${privError.message}` },
      { status: 400 }
    );
  }

  if (body.amenities && body.amenities.length > 0) {
    await supabase.from("property_amenities").insert(
      body.amenities.map((amenity) => ({
        property_id: property.id,
        amenity: amenity.trim(),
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
        is_approved: false,
        uploaded_by: user.id,
      }))
    );
  }

  if (body.documents && body.documents.length > 0) {
    await supabase.from("property_documents").insert(
      body.documents.map((d) => ({
        property_id: property.id,
        document_type: d.documentType,
        storage_path: d.storagePath,
        file_name: d.fileName,
        file_size_bytes: d.fileSizeBytes,
        uploaded_by: user.id,
      }))
    );
  }

  const { data: submission } = await supabase
    .from("property_submissions")
    .insert({
      property_id: property.id,
      submitted_by: user.id,
      status: "submitted",
      leakage_flags: leakageFlags,
    })
    .select("submission_code")
    .single();

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "property_submitted",
    entity_type: "properties",
    entity_id: property.id,
    metadata: {
      public_listing_id: property.public_listing_id,
      submission_code: submission?.submission_code ?? null,
      leakage_flags_count: leakageFlags.length,
    },
  });

  return NextResponse.json({
    propertyId: property.id,
    publicListingId: property.public_listing_id,
    submissionCode: submission?.submission_code ?? "PENDING",
    leakageFlagsCount: leakageFlags.length,
  });
}
