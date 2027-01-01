"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Handshake, Home, Upload } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/format/currency";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { watermarkAndCompressImage } from "@/lib/privacy/watermark";
import { scanPhotoForLeakage } from "@/lib/privacy/photoScan";
import type { LeakageFlag } from "@/lib/privacy/leakageCheck";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormFields";
import { AlertBanner } from "@/components/ui/States";

const AMENITY_OPTIONS = [
  "Lift",
  "24x7 Security",
  "Power Backup",
  "Covered Parking",
  "Gymnasium",
  "Clubhouse",
  "Swimming Pool",
  "CCTV",
  "Vastu Compliant",
];

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function SubmitPropertyPage() {
  const configured = isSupabaseConfigured();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    propertyId: string;
    submissionCode: string;
    publicListingId: string;
    autoPublished?: boolean;
    leakageFlagsCount: number;
  } | null>(null);

  // Basic Info
  const [category, setCategory] = useState("residential_apartment");
  const [intent, setIntent] = useState<"sale" | "rent">("sale");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [askingPrice, setAskingPrice] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(true);

  // Specifications (all optional for easy listing)
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [balconies, setBalconies] = useState("");
  const [carpetAreaSqft, setCarpetAreaSqft] = useState("");
  const [builtUpAreaSqft, setBuiltUpAreaSqft] = useState("");
  const [plotAreaValue, setPlotAreaValue] = useState("");
  const [plotAreaUnit, setPlotAreaUnit] = useState<"sq_yd" | "sq_ft">("sq_yd");
  const [furnishing, setFurnishing] = useState("semi_furnished");
  const [floorNumber, setFloorNumber] = useState("");
  const [totalFloors, setTotalFloors] = useState("");
  const [parkingSpaces, setParkingSpaces] = useState("0");
  const [ageOfProperty, setAgeOfProperty] = useState("");
  const [availability, setAvailability] = useState("Ready to Move");
  const [amenities, setAmenities] = useState<string[]>([]);

  // Location
  const [stateName, setStateName] = useState("Gujarat");
  const [city, setCity] = useState("Ahmedabad");
  const [locality, setLocality] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [googleMapsLink, setGoogleMapsLink] = useState("");

  // Media
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

  // Lister Role & Optional Owner Info
  const [listerType, setListerType] = useState<"owner" | "broker_referrer">("broker_referrer");
  const [ownerLegalName, setOwnerLegalName] = useState("");
  const [ownerMobile, setOwnerMobile] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [acceptedPartnerAgreement, setAcceptedPartnerAgreement] = useState(false);

  function toggleAmenity(item: string) {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase is not configured. Add credentials to .env.local first.");
      return;
    }

    if (!locality.trim() || locality.trim().length > 20) {
      setError("General Locality must be a short area name (max 20 letters, no numbers).");
      return;
    }
    if (fullAddress.trim().length < 5) {
      setError("Private Full Exact Address is compulsory.");
      return;
    }
    if (photoFiles.length === 0) {
      setError("Please upload at least 1 property photograph.");
      return;
    }
    if (listerType === "broker_referrer" && !acceptedPartnerAgreement) {
      setError(
        "Please accept the Broker & Referrer Partnership Agreement before publishing."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please sign in to submit a property.");
        return;
      }

      const uploadedMedia: {
        storagePath: string;
        publicUrl: string;
        isWatermarked: boolean;
      }[] = [];
      const photoFlags: LeakageFlag[] = [];

      for (let i = 0; i < photoFiles.length; i++) {
        const file = photoFiles[i];
        if (!file.type.startsWith("image/") || file.size > MAX_FILE_SIZE_BYTES) {
          throw new Error(`Invalid photo "${file.name}". Max 5MB image files allowed.`);
        }
        const detected = await scanPhotoForLeakage(file, i);
        if (detected.length > 0) {
          photoFlags.push(...detected);
        }
        const watermarkedBlob = await watermarkAndCompressImage(file);
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("property-public-media")
          .upload(path, watermarkedBlob, { contentType: "image/jpeg" });
        if (upErr) throw new Error(`Photo upload failed: ${upErr.message}`);

        const { data: pubData } = supabase.storage
          .from("property-public-media")
          .getPublicUrl(path);

        uploadedMedia.push({
          storagePath: path,
          publicUrl: pubData.publicUrl,
          isWatermarked: true,
        });
      }

      const computedPlotSqYd = plotAreaValue
        ? plotAreaUnit === "sq_ft"
          ? Math.round((Number(plotAreaValue) / 9) * 100) / 100
          : Number(plotAreaValue)
        : null;

      const res = await fetch("/api/properties/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          intent,
          title,
          description,
          askingPrice: Number(askingPrice),
          isNegotiable,
          bedrooms: bedrooms ? Number(bedrooms) : null,
          bathrooms: bathrooms ? Number(bathrooms) : null,
          balconies: balconies ? Number(balconies) : null,
          carpetAreaSqft: carpetAreaSqft ? Number(carpetAreaSqft) : null,
          builtUpAreaSqft: builtUpAreaSqft ? Number(builtUpAreaSqft) : null,
          plotAreaSqYd: computedPlotSqYd,
          furnishing,
          floorNumber: floorNumber ? Number(floorNumber) : null,
          totalFloors: totalFloors ? Number(totalFloors) : null,
          parkingSpaces: Number(parkingSpaces || 0),
          ageOfProperty,
          availability,
          state: stateName,
          city,
          locality,
          fullAddress,
          googleMapsLink,
          amenities,
          listerType,
          ownerLegalName,
          ownerMobile,
          ownerEmail,
          media: uploadedMedia,
          photoFlags,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Submission failed.");
      }

      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit property.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <Card>
          <CardContent className="space-y-4 pt-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {result.autoPublished
                ? "Property Published Live!"
                : "Property Held for Admin Review"}
            </h1>
            <p className="text-sm text-slate-600">
              Submission ID: <strong className="font-mono">{result.submissionCode}</strong>{" "}
              | Public Listing ID:{" "}
              <strong className="font-mono">{result.publicListingId}</strong>
            </p>
            <p className="text-xs text-slate-500">
              {result.autoPublished
                ? "Your listing and photos passed automated privacy checks and are live now. Our Admin team may add the Verified badge after review."
                : "Your listing and photos are uploaded! Automated checks spotted possible contact info (in text or a photo), so it has been sent to Admin for approval—nothing was deleted, and you can also remove flagged photos in My Submissions."}
            </p>
            {result.leakageFlagsCount > 0 && (
              <AlertBanner variant="warning">
                Automated privacy check detected {result.leakageFlagsCount} potential
                contact detail(s) in your title/description and held it for admin review.
              </AlertBanner>
            )}
            <div className="flex justify-center gap-3 pt-3">
              {result.autoPublished && (
                <Link
                  href={`/properties/${result.propertyId}`}
                  className="rounded-lg bg-[#9A7B4F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#866A42]"
                >
                  View Live Listing
                </Link>
              )}
              <Link
                href="/dashboard/properties"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Track My Submissions
              </Link>
              <Link
                href="/dashboard"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Dashboard
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7B4F]">
            Quick &amp; Easy Listing
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Submit a Property</h1>
          <p className="mt-1 text-sm text-slate-500">
            Step {step} of 4 — Fast submission for property owners, brokers &amp; referrers.
          </p>
        </div>
        <Link
          href="/dashboard/properties"
          className="text-xs font-semibold text-slate-700 hover:underline"
        >
          View My Submissions &rarr;
        </Link>
      </div>

      {!configured && (
        <AlertBanner variant="warning" title="Database Not Configured">
          Configure <code className="font-mono text-xs">.env.local</code> and apply migrations
          to submit properties.
        </AlertBanner>
      )}

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 && "1. Basic Property Information"}
              {step === 2 && "2. Specifications & Amenities (Optional)"}
              {step === 3 && "3. Location & Photos"}
              {step === 4 && "4. Confirm Role (Owner vs. Broker / Referrer)"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Do not include phone numbers, emails, or WhatsApp links in descriptions."}
              {step === 2 && "Fill in whatever details you know—all fields on this step are optional."}
              {step === 3 && "General locality is public; exact address & Maps link stay private."}
              {step === 4 && "Confirm whether you are the owner or listing as a broker/referrer."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {step === 1 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Property Category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  >
                    {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Sale / Rent"
                    value={intent}
                    onChange={(e) => setIntent(e.target.value as "sale" | "rent")}
                    required
                  >
                    <option value="sale">For Sale</option>
                    <option value="rent">For Rent / Lease</option>
                  </Select>
                </div>

                <Input
                  label="Property Title"
                  placeholder="e.g., 3BHK Apartment in Juhapura"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />

                <Textarea
                  label="Property Description"
                  rows={3}
                  placeholder="Short description of the property (no phone numbers or links)..."
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Asking Price (INR)"
                    type="number"
                    min={1}
                    placeholder="e.g., 6800000"
                    required
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(e.target.value)}
                  />
                  <div className="flex items-end pb-2.5">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isNegotiable}
                        onChange={(e) => setIsNegotiable(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      Price is negotiable
                    </label>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Bedrooms"
                    type="number"
                    min={0}
                    placeholder="e.g., 3"
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    min={0}
                    placeholder="e.g., 2"
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                  />
                  <Input
                    label="Balconies"
                    type="number"
                    min={0}
                    placeholder="e.g., 1"
                    value={balconies}
                    onChange={(e) => setBalconies(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Carpet Area (sq.ft.)"
                    type="number"
                    min={1}
                    value={carpetAreaSqft}
                    onChange={(e) => setCarpetAreaSqft(e.target.value)}
                  />
                  <Input
                    label="Built-up Area (sq.ft.)"
                    type="number"
                    min={1}
                    value={builtUpAreaSqft}
                    onChange={(e) => setBuiltUpAreaSqft(e.target.value)}
                  />
                  <div className="space-y-1.5">
                    <label
                      htmlFor="plotAreaValue"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Plot Area
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="plotAreaValue"
                        type="number"
                        min={1}
                        placeholder={plotAreaUnit === "sq_yd" ? "e.g., 320" : "e.g., 2880"}
                        value={plotAreaValue}
                        onChange={(e) => setPlotAreaValue(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
                      />
                      <select
                        aria-label="Plot area unit"
                        value={plotAreaUnit}
                        onChange={(e) =>
                          setPlotAreaUnit(e.target.value as "sq_yd" | "sq_ft")
                        }
                        className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2.5 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="sq_yd">sq. yd. / Var</option>
                        <option value="sq_ft">sq. ft.</option>
                      </select>
                    </div>
                    {plotAreaValue && Number(plotAreaValue) > 0 && (
                      <p className="text-xs text-slate-500">
                        {plotAreaUnit === "sq_ft"
                          ? `≈ ${(Number(plotAreaValue) / 9).toFixed(2).replace(/\.00$/, "")} sq. yd. / Var`
                          : `≈ ${(Number(plotAreaValue) * 9).toLocaleString("en-IN")} sq. ft.`}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    label="Furnishing"
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value)}
                  >
                    <option value="unfurnished">Unfurnished</option>
                    <option value="semi_furnished">Semi-furnished</option>
                    <option value="fully_furnished">Fully furnished</option>
                  </Select>
                  <Input
                    label="Floor Number"
                    type="number"
                    value={floorNumber}
                    onChange={(e) => setFloorNumber(e.target.value)}
                  />
                  <Input
                    label="Total Floors"
                    type="number"
                    min={0}
                    value={totalFloors}
                    onChange={(e) => setTotalFloors(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Parking Spaces"
                    type="number"
                    min={0}
                    value={parkingSpaces}
                    onChange={(e) => setParkingSpaces(e.target.value)}
                  />
                  <Input
                    label="Age of Property"
                    placeholder="e.g., 2 Years"
                    value={ageOfProperty}
                    onChange={(e) => setAgeOfProperty(e.target.value)}
                  />
                  <Input
                    label="Availability"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                  />
                </div>
                <div className="space-y-2 pt-2">
                  <p className="text-sm font-medium text-slate-800">Amenities</p>
                  <div className="flex flex-wrap gap-2">
                    {AMENITY_OPTIONS.map((item) => {
                      const active = amenities.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleAmenity(item)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                            active
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="State"
                    required
                    placeholder="e.g., Gujarat"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                  />
                  <Input
                    label="City"
                    required
                    placeholder="e.g., Ahmedabad"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <Input
                    label="General Locality (Public)"
                    required
                    maxLength={20}
                    placeholder="e.g., Juhapura, Sarkhej"
                    value={locality}
                    onChange={(e) =>
                      setLocality(
                        e.target.value.replace(/[^a-zA-Z\s-]/g, "").slice(0, 20)
                      )
                    }
                    helperText="Area name only (max 20 letters, no flat/building numbers)."
                  />
                </div>
                <Textarea
                  label="Private Full Exact Address / Landmark (Never Shown Publicly)"
                  required
                  rows={2}
                  placeholder="Flat / House No., Society, Street, Landmark..."
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                />
                <Input
                  label="Google Maps Location Link (Optional, Private)"
                  type="url"
                  placeholder="https://maps.google.com/..."
                  value={googleMapsLink}
                  onChange={(e) => setGoogleMapsLink(e.target.value)}
                  helperText="Kept strictly private for Admin staff and site visit coordination."
                />

                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-[#9A7B4F] hover:bg-slate-100/80">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs">
                    <Upload className="h-5 w-5 text-[#9A7B4F]" />
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    Property Photographs <span className="text-red-600">*</span>
                  </span>
                  <span className="text-xs text-slate-600">
                    Tap anywhere in this box to open your Gallery &amp; select photos (Auto-watermarked)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => setPhotoFiles(Array.from(e.target.files || []))}
                    className="sr-only"
                  />
                  {photoFiles.length > 0 && (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                      {photoFiles.length} photo(s) selected (max 5MB each)
                    </span>
                  )}
                </label>
              </>
            )}

            {step === 4 && (
              <>
                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-slate-900">
                    How are you listing this property? <span className="text-red-600">*</span>
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setListerType("broker_referrer")}
                      className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                        listerType === "broker_referrer"
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-sm">
                        <span className="flex items-center gap-2">
                          <Handshake className="h-4 w-4 text-[#D6B88C]" />
                          I am a Broker / Referrer
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border ${
                            listerType === "broker_referrer"
                              ? "border-[#D6B88C] bg-[#D6B88C] text-slate-900"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {listerType === "broker_referrer" && (
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          )}
                        </span>
                      </div>
                      <p
                        className={`mt-1.5 text-xs leading-relaxed ${
                          listerType === "broker_referrer" ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        Eligible for commission / side income when the deal closes. Owner
                        details below are optional.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setListerType("owner")}
                      className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                        listerType === "owner"
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-sm">
                        <span className="flex items-center gap-2">
                          <Home className="h-4 w-4 text-[#D6B88C]" />
                          I am the Property Owner
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border ${
                            listerType === "owner"
                              ? "border-[#D6B88C] bg-[#D6B88C] text-slate-900"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {listerType === "owner" && (
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          )}
                        </span>
                      </div>
                      <p
                        className={`mt-1.5 text-xs leading-relaxed ${
                          listerType === "owner" ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        Confirming I own this property. Note: Property owners do not receive
                        referral commission.
                      </p>
                    </button>
                  </div>
                </div>

                <AlertBanner variant="info">
                  {listerType === "broker_referrer"
                    ? "Owner name and mobile number are optional—Admin can contact you directly using your account details."
                    : "Your contact details remain strictly private from public visitors."}
                </AlertBanner>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Owner Name (Optional)"
                    placeholder="Leave blank if you prefer Admin to contact you"
                    value={ownerLegalName}
                    onChange={(e) => setOwnerLegalName(e.target.value)}
                  />
                  <Input
                    label="Owner Mobile Number (Optional)"
                    type="tel"
                    placeholder="Optional"
                    value={ownerMobile}
                    onChange={(e) => setOwnerMobile(e.target.value)}
                  />
                </div>
                <Input
                  label="Owner Email (Optional)"
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                />
              </>
            )}

            {step === 4 && listerType === "broker_referrer" && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={acceptedPartnerAgreement}
                  onChange={(e) => setAcceptedPartnerAgreement(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#9A7B4F]"
                />
                <span>
                  I accept the{" "}
                  <Link
                    href="/broker-agreement"
                    target="_blank"
                    className="font-semibold text-[#9A7B4F] underline"
                  >
                    Broker &amp; Referrer Partnership Agreement
                  </Link>{" "}
                  and confirm I have the owner&apos;s consent to submit this property.
                </span>
              </label>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-5">
              {step > 1 ? (
                <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>
                  Previous
                </Button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <Button
                  type="button"
                  onClick={() => {
                    setError(null);
                    if (step === 3) {
                      if (!locality.trim() || locality.trim().length > 20) {
                        setError(
                          "General Locality must be a short area name (max 20 letters, no numbers)."
                        );
                        return;
                      }
                      if (fullAddress.trim().length < 5) {
                        setError("Private Full Exact Address is compulsory.");
                        return;
                      }
                      if (photoFiles.length === 0) {
                        setError("Please upload at least 1 property photograph.");
                        return;
                      }
                    }
                    setStep(step + 1);
                  }}
                >
                  Continue
                </Button>
              ) : (
                <Button type="submit" isLoading={submitting}>
                  Publish
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
