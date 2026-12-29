import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

const ALLOWED_LANGS = new Set(["en", "hi", "gu", "hinglish"]);

export async function GET(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`tts:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many audio requests." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const rawText = (searchParams.get("text") || "").trim();
  const rawLang = (searchParams.get("lang") || "en").trim().toLowerCase();
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : "en";

  if (!rawText) {
    return NextResponse.json({ error: "Text is required." }, { status: 400 });
  }

  // Keep TTS payload concise for fast mobile playback
  const text = rawText.slice(0, 220);
  const tl =
    lang === "hi" || lang === "hinglish"
      ? "hi"
      : lang === "gu"
        ? "gu"
        : "en";

  const upstreamUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(
    text
  )}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(upstreamUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "TTS upstream unavailable." },
        { status: 502 }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "TTS request timed out." },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
