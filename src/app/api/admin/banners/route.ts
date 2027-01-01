import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  DEFAULT_HOMEPAGE_BANNERS,
  type HomepageBannerSettings,
  type HomepageBannerSlide,
} from "@/config/banners";
import { getCurrentUserContext } from "@/lib/auth/session";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function GET() {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isInternalStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(DEFAULT_HOMEPAGE_BANNERS);
  }

  const { data } = await supabase
    .from("platform_settings")
    .select("value")
    .eq("key", "homepage_banners")
    .maybeSingle();

  const val = data?.value as Partial<HomepageBannerSettings> | null;
  if (!val || !Array.isArray(val.slides)) {
    return NextResponse.json(DEFAULT_HOMEPAGE_BANNERS);
  }

  return NextResponse.json({
    enabled: typeof val.enabled === "boolean" ? val.enabled : true,
    slides: val.slides,
  });
}

export async function POST(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isAdmin) {
    return NextResponse.json(
      { error: "Super Admin permissions required." },
      { status: 403 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as Partial<HomepageBannerSettings>;
  const enabled = typeof body.enabled === "boolean" ? body.enabled : true;
  const rawSlides = Array.isArray(body.slides) ? body.slides : [];

  const sanitizedSlides: HomepageBannerSlide[] = rawSlides
    .slice(0, 12)
    .map((s, idx) => ({
      id: (s.id || `slide-${Date.now()}-${idx}`).trim(),
      badge: (s.badge ?? "").trim().slice(0, 60),
      title: (s.title ?? "").trim().slice(0, 120),
      subtitle: (s.subtitle ?? "").trim().slice(0, 240),
      ctaLabel: (s.ctaLabel ?? "").trim().slice(0, 40),
      ctaHref: (s.ctaHref ?? "").trim().slice(0, 300),
      imageUrl: s.imageUrl ? String(s.imageUrl).trim() : null,
      theme: (
        s.theme === "emerald_gold" || s.theme === "slate_bronze"
          ? s.theme
          : "navy_gold"
      ) as HomepageBannerSlide["theme"],
      isActive: typeof s.isActive === "boolean" ? s.isActive : true,
    }))
    .filter((s) => s.title.length > 0 || Boolean(s.imageUrl));

  const payload: HomepageBannerSettings = {
    enabled,
    slides: sanitizedSlides,
  };

  const { error } = await supabase.from("platform_settings").upsert(
    {
      key: "homepage_banners",
      value: payload,
      description: "Homepage 16:9 sliding ad and benefit banners",
      is_public: true,
      updated_by: ctx.userId,
    },
    { onConflict: "key" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "homepage_banners_updated",
    entity_type: "platform_settings",
    entity_id: "homepage_banners",
    metadata: { enabled, slides_count: sanitizedSlides.length },
  });

  revalidatePath("/");

  return NextResponse.json({ saved: true, ...payload });
}

export async function PUT(request: Request) {
  const ctx = await getCurrentUserContext();
  if (!ctx.configured || !ctx.userId || !ctx.isAdmin) {
    return NextResponse.json(
      { error: "Super Admin permissions required." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, or WebP images are allowed." },
      { status: 400 }
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Banner image must be under 5 MB." },
      { status: 400 }
    );
  }

  const storageClient = tryCreateAdminClient() ?? (await createClient());
  if (!storageClient) {
    return NextResponse.json({ error: "Storage unavailable." }, { status: 503 });
  }

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `banners/banner-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await storageClient.storage
    .from("property-public-media")
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json({ error: uploadErr.message }, { status: 400 });
  }

  const {
    data: { publicUrl },
  } = storageClient.storage.from("property-public-media").getPublicUrl(path);

  return NextResponse.json({ url: publicUrl });
}
