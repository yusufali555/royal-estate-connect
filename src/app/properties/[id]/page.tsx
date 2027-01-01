import React, { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_LABELS, formatPrice, FURNISHING_LABELS } from "@/lib/format/currency";
import { PUBLIC_PROPERTY_SELECT } from "@/lib/privacy/sanitize";
import type { PublicProperty } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { ApproximateLocationMap } from "@/components/maps/ApproximateLocationMap";
import { LikePropertyButton } from "@/components/marketplace/LikePropertyButton";
import { InstantEnquiryButton } from "@/components/marketplace/InstantEnquiryButton";
import { PropertyEnquiryForm } from "@/components/marketplace/PropertyEnquiryForm";
import { PropertyPhotoGallery } from "@/components/properties/PropertyPhotoGallery";
import { SharePropertyButton } from "@/components/properties/SharePropertyButton";
import { DownloadPosterButton } from "@/components/properties/DownloadPosterButton";
import { TranslateListingButton } from "@/components/properties/TranslateListingBlock";
import { AlertBanner, LoadingState } from "@/components/ui/States";

async function PropertyDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="warning">Supabase is not configured yet.</AlertBanner>
      </div>
    );
  }

  // Explicitly select ONLY public-safe columns from properties
  const { data } = await supabase
    .from("properties")
    .select(PUBLIC_PROPERTY_SELECT)
    .eq("id", id)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const property = data as PublicProperty;

  const [mediaRes, amenitiesRes, authRes, contactRes] = await Promise.all([
    supabase
      .from("property_media")
      .select("id, media_type, public_url, is_watermarked, sort_order")
      .eq("property_id", property.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_amenities")
      .select("amenity")
      .eq("property_id", property.id),
    supabase.auth.getUser(),
    supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "contact_details")
      .maybeSingle(),
  ]);

  const contactVal =
    (contactRes.data?.value as { phone?: string } | null) ?? null;
  const liveSupportPhone = contactVal?.phone || brandConfig.supportPhone;

  let isLiked = false;
  let isOwner = false;
  let signedInUser: {
    name: string;
    phone: string;
    email: string;
  } | null = null;

  if (authRes.data.user) {
    const [savedRes, profileRes, ownerRes] = await Promise.all([
      supabase
        .from("saved_properties")
        .select("id")
        .eq("user_id", authRes.data.user.id)
        .eq("property_id", property.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, phone, email")
        .eq("id", authRes.data.user.id)
        .maybeSingle(),
      supabase
        .from("properties")
        .select("id")
        .eq("id", property.id)
        .eq("created_by", authRes.data.user.id)
        .maybeSingle(),
    ]);
    isLiked = Boolean(savedRes.data);
    isOwner = Boolean(ownerRes.data);
    signedInUser = {
      name:
        profileRes.data?.full_name ||
        authRes.data.user.email?.split("@")[0] ||
        "",
      phone: profileRes.data?.phone || "",
      email: profileRes.data?.email || authRes.data.user.email || "",
    };
  }

  const photos = (mediaRes.data ?? []).filter((m) => m.public_url);
  const amenities = (amenitiesRes.data ?? []).map((a) => a.amenity);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="navy">{property.public_listing_id}</Badge>
          <Badge variant="bronze">
            {property.intent === "sale" ? "For Sale" : "For Rent"} •{" "}
            {CATEGORY_LABELS[property.category]}
          </Badge>
          {property.is_verified && (
            <Badge variant="success">
              <ShieldCheck className="h-3 w-3" />
              Admin Verified
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          <SharePropertyButton
            propertyId={property.id}
            title={property.title}
            locality={`${property.locality}, ${property.city}`}
            priceText={`${formatPrice(property.asking_price)}${property.intent === "rent" ? " / month" : ""}`}
          />
          <DownloadPosterButton
            publicListingId={property.public_listing_id}
            title={property.title}
            intentLabel={property.intent === "sale" ? "For Sale" : "For Rent"}
            categoryLabel={CATEGORY_LABELS[property.category]}
            locality={property.locality}
            city={property.city}
            priceText={`${formatPrice(Number(property.asking_price))}${
              property.intent === "rent" ? " / month" : ""
            }`}
            specsText={[
              property.bedrooms !== null ? `${property.bedrooms} BHK` : null,
              property.carpet_area_sqft
                ? `${property.carpet_area_sqft} sq.ft.`
                : null,
              property.furnishing ? FURNISHING_LABELS[property.furnishing] : null,
            ]
              .filter(Boolean)
              .join(" • ")}
            coverPhotoUrl={photos[0]?.public_url ?? null}
            supportPhone={liveSupportPhone}
          />
          {!isOwner && (
            <LikePropertyButton
              propertyId={property.id}
              initialLiked={isLiked}
              size="md"
            />
          )}
          <Link href="/buy" className="text-xs font-semibold text-slate-600 hover:underline">
            &larr; Back to Listings
          </Link>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Photos */}
          <PropertyPhotoGallery photos={photos} title={property.title} />

          {/* Core Summary */}
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {property.title}
                  </h1>
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="h-4 w-4 text-[#9A7B4F]" />
                    {property.locality}, {property.city}, {property.state}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-2xl font-bold text-slate-900">
                    {formatPrice(Number(property.asking_price))}
                  </p>
                  <p className="text-xs text-slate-500">
                    {property.is_negotiable ? "Negotiable" : "Fixed Price"} •{" "}
                    {property.availability}
                  </p>
                </div>
              </div>

              {!isOwner && (
                <div className="pt-1">
                  <InstantEnquiryButton
                    propertyId={property.id}
                    publicListingId={property.public_listing_id}
                    signedInUser={signedInUser}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 border-y border-slate-100 py-4 text-sm sm:grid-cols-4">
                {property.bedrooms !== null && (
                  <div>
                    <p className="text-xs text-slate-500">Bedrooms</p>
                    <p className="font-semibold text-slate-900">{property.bedrooms}</p>
                  </div>
                )}
                {property.bathrooms !== null && (
                  <div>
                    <p className="text-xs text-slate-500">Bathrooms</p>
                    <p className="font-semibold text-slate-900">{property.bathrooms}</p>
                  </div>
                )}
                {property.carpet_area_sqft && (
                  <div>
                    <p className="text-xs text-slate-500">Carpet Area</p>
                    <p className="font-semibold text-slate-900">
                      {property.carpet_area_sqft} sq.ft.
                    </p>
                  </div>
                )}
                {property.plot_area_sq_yd && (
                  <div>
                    <p className="text-xs text-slate-500">Plot Area</p>
                    <p className="font-semibold text-slate-900">
                      {property.plot_area_sq_yd} sq.yd. / Var (
                      {Math.round(Number(property.plot_area_sq_yd) * 9).toLocaleString("en-IN")}{" "}
                      sq.ft.)
                    </p>
                  </div>
                )}
                {property.furnishing && (
                  <div>
                    <p className="text-xs text-slate-500">Furnishing</p>
                    <p className="font-semibold text-slate-900">
                      {FURNISHING_LABELS[property.furnishing]}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">Overview</h2>
                  <TranslateListingButton
                    title={property.title}
                    description={property.description}
                  />
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {property.description}
                </p>
              </div>

              {amenities.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Amenities</h2>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {amenities.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#9A7B4F]" />
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Approximate Map */}
          <Card>
            <CardContent className="space-y-3 pt-6">
              <h2 className="text-base font-semibold text-slate-900">
                Approximate Locality Map
              </h2>
              <ApproximateLocationMap
                lat={property.approx_lat}
                lng={property.approx_lng}
                locality={property.locality}
                city={property.city}
              />
            </CardContent>
          </Card>
        </div>

        {/* Enquiry Form (hidden for the user who listed this property) */}
        <div id="enquiry-desk" className="lg:col-span-4">
          <div className="sticky top-24">
            {isOwner ? (
              <Card>
                <CardContent className="space-y-3 pt-6">
                  <Badge variant="bronze">Your Listing</Badge>
                  <h2 className="text-base font-bold text-slate-900">
                    This is your published property
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Buyers and tenants can send enquiries on this page. Manage or update your listing from your dashboard.
                  </p>
                  <Link
                    href="/dashboard/properties"
                    className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Manage My Properties &rarr;
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                <PropertyEnquiryForm
                  propertyId={property.id}
                  publicListingId={property.public_listing_id}
                  propertyTitle={property.title}
                  signedInUser={signedInUser}
                />
                <a
                  href={`https://wa.me/${liveSupportPhone.replace(
                    /\D/g,
                    ""
                  )}?text=${encodeURIComponent(
                    `Hello Royal Estate Connect, I am interested in "${property.title}" (${property.public_listing_id}). Please share more details.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  Chat on WhatsApp About This Property
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState message="Loading property details..." />}>
      <PropertyDetailContent params={params} />
    </Suspense>
  );
}
