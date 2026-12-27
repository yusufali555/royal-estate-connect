"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Upload } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/format/currency";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { watermarkAndCompressImage } from "@/lib/privacy/watermark";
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
    submissionCode: string;
    publicListingId: string;
    leakageFlagsCount: number;
  } | null>(null);

  // Basic Info
  const [category, setCategory] = useState("residential_apartment");
  const [intent, setIntent] = useState<"sale" | "rent">("sale");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [askingPrice, setAskingPrice] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(true);

  // Specifications
  const [bedrooms, setBedrooms] = useState("3");
  const [bathrooms, setBathrooms] = useState("2");
  const [balconies, setBalconies] = useState("1");
  const [carpetAreaSqft, setCarpetAreaSqft] = useState("");
  const [builtUpAreaSqft, setBuiltUpAreaSqft] = useState("");
  const [furnishing, setFurnishing] = useState("semi_furnished");
  const [floorNumber, setFloorNumber] = useState("");
  const [totalFloors, setTotalFloors] = useState("");
  const [parkingSpaces, setParkingSpaces] = useState("1");
  const [ageOfProperty, setAgeOfProperty] = useState("1-3 Years");
  const [availability, setAvailability] = useState("Ready to Move");
  const [amenities, setAmenities] = useState<string[]>([]);

  // Location
  const [stateName, setStateName] = useState("");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [exactLat, setExactLat] = useState("");
  const [exactLng, setExactLng] = useState("");

  // Media & Docs
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [docFiles, setDocFiles] = useState<File[]>([]);

  // Private Ownership
  const [ownerLegalName, setOwnerLegalName] = useState("");
  const [ownerMobile, setOwnerMobile] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [relationshipToProperty, setRelationshipToProperty] = useState("Owner");
  const [ownershipAuthorization, setOwnershipAuthorization] = useState(false);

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

    if (!ownershipAuthorization) {
      setError("Please confirm ownership or valid authorization to list this property.");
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

      for (const file of photoFiles) {
        if (!file.type.startsWith("image/") || file.size > MAX_FILE_SIZE_BYTES) {
          throw new Error(`Invalid photo "${file.name}". Max 5MB image files allowed.`);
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

      const uploadedDocs: {
        storagePath: string;
        fileName: string;
        fileSizeBytes: number;
        documentType: string;
      }[] = [];

      for (const doc of docFiles) {
        if (doc.size > MAX_FILE_SIZE_BYTES) {
          throw new Error(`Document "${doc.name}" exceeds 5MB limit.`);
        }
        const path = `${user.id}/${Date.now()}-${doc.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: docErr } = await supabase.storage
          .from("property-private-docs")
          .upload(path, doc);
        if (docErr) throw new Error(`Document upload failed: ${docErr.message}`);

        uploadedDocs.push({
          storagePath: path,
          fileName: doc.name,
          fileSizeBytes: doc.size,
          documentType: "ownership_or_authorization",
        });
      }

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
          exactLat: exactLat ? Number(exactLat) : null,
          exactLng: exactLng ? Number(exactLng) : null,
          amenities,
          ownerLegalName,
          ownerMobile,
          ownerEmail,
          relationshipToProperty,
          ownershipAuthorization,
          media: uploadedMedia,
          documents: uploadedDocs,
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
              Property Submitted for Admin Review
            </h1>
            <p className="text-sm text-slate-600">
              Submission ID: <strong className="font-mono">{result.submissionCode}</strong>{" "}
              | Public Listing ID:{" "}
              <strong className="font-mono">{result.publicListingId}</strong>
            </p>
            <p className="text-xs text-slate-500">
              Status is <strong>SUBMITTED (Pending Review)</strong>. Your property will
              not be visible publicly until verified and approved by our Admin team.
            </p>
            {result.leakageFlagsCount > 0 && (
              <AlertBanner variant="warning">
                Automated privacy check detected {result.leakageFlagsCount} potential
                contact detail(s) in your title/description and flagged it for admin review.
              </AlertBanner>
            )}
            <div className="flex justify-center gap-3 pt-3">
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
            Guided Listing Submission
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Submit a Property</h1>
          <p className="mt-1 text-sm text-slate-500">
            Step {step} of 4 — Private ownership &amp; exact address fields are never exposed publicly.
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
          Configure <code className="font-mono text-xs">.env.local</code> and apply Phase 1 &amp;
          Phase 2 migrations to submit properties.
        </AlertBanner>
      )}

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 && "1. Basic Property Information"}
              {step === 2 && "2. Specifications & Amenities"}
              {step === 3 && "3. Location & Media (Auto-Watermarked)"}
              {step === 4 && "4. Private Ownership & Authorization"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Do not include phone numbers, emails, or WhatsApp links in descriptions."}
              {step === 2 && "Accurate dimensions help Admin match verified buyer requirements."}
              {step === 3 && "Photos are watermarked automatically; private address stays hidden."}
              {step === 4 && "Strictly restricted to authorized Admin staff."}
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
                  placeholder="e.g., Spacious 3BHK Apartment with Park View"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />

                <Textarea
                  label="Property Description"
                  rows={4}
                  placeholder="Describe layout, natural light, connectivity, and society highlights (no phone/email/links)..."
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Asking Price (INR)"
                    type="number"
                    min={1}
                    placeholder="e.g., 14500000"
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
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                  />
                  <Input
                    label="Bathrooms"
                    type="number"
                    min={0}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                  />
                  <Input
                    label="Balconies"
                    type="number"
                    min={0}
                    value={balconies}
                    onChange={(e) => setBalconies(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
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
                    placeholder="e.g., Maharashtra"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                  />
                  <Input
                    label="City"
                    required
                    placeholder="e.g., Mumbai"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <Input
                    label="General Locality (Public)"
                    required
                    placeholder="e.g., Andheri West"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                  />
                </div>
                <Textarea
                  label="Private Full Address (Never Shown Publicly)"
                  required
                  rows={2}
                  placeholder="Flat/Plot number, Building name, Street, Landmark..."
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Exact Latitude (Optional, Private)"
                    type="number"
                    step="any"
                    placeholder="e.g., 19.1364"
                    value={exactLat}
                    onChange={(e) => setExactLat(e.target.value)}
                    helperText="Automatically rounded to ~1.1km radius for public maps."
                  />
                  <Input
                    label="Exact Longitude (Optional, Private)"
                    type="number"
                    step="any"
                    placeholder="e.g., 72.8296"
                    value={exactLng}
                    onChange={(e) => setExactLng(e.target.value)}
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                    <Upload className="h-4 w-4 text-[#9A7B4F]" />
                    Property Photographs (Auto-watermarked &amp; compressed)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => setPhotoFiles(Array.from(e.target.files || []))}
                    className="block w-full text-xs text-slate-600"
                  />
                  {photoFiles.length > 0 && (
                    <p className="text-xs text-slate-500">
                      {photoFiles.length} photo(s) selected (max 5MB each).
                    </p>
                  )}
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <AlertBanner variant="info" title="Strict Privacy Protection">
                  Owner legal name, mobile, email, and uploaded ownership documents are stored
                  in restricted tables/buckets accessible only to you and authorized Admin staff.
                </AlertBanner>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Owner Legal Name"
                    required
                    value={ownerLegalName}
                    onChange={(e) => setOwnerLegalName(e.target.value)}
                  />
                  <Input
                    label="Owner Mobile Number"
                    type="tel"
                    required
                    value={ownerMobile}
                    onChange={(e) => setOwnerMobile(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Owner Email (Optional)"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                  />
                  <Select
                    label="Relationship to Property"
                    value={relationshipToProperty}
                    onChange={(e) => setRelationshipToProperty(e.target.value)}
                  >
                    <option value="Owner">Direct Owner</option>
                    <option value="Authorized Family Member">Authorized Family Member</option>
                    <option value="Mandate Broker">Mandate Broker</option>
                    <option value="Builder Representative">Builder Representative</option>
                  </Select>
                </div>

                <div className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                    <Lock className="h-4 w-4 text-[#9A7B4F]" />
                    Supporting Ownership / Authorization Documents (Private Bucket)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    multiple
                    onChange={(e) => setDocFiles(Array.from(e.target.files || []))}
                    className="block w-full text-xs text-slate-600"
                  />
                </div>

                <label className="flex items-start gap-2.5 pt-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ownershipAuthorization}
                    onChange={(e) => setOwnershipAuthorization(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    I confirm that I am the legal owner or hold valid authorization to submit
                    this property for review.
                  </span>
                </label>
              </>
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
                <Button type="button" onClick={() => setStep(step + 1)}>
                  Continue
                </Button>
              ) : (
                <Button type="submit" isLoading={submitting}>
                  Submit for Admin Review
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
