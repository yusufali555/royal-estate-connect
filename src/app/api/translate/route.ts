import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

async function translateText(text: string, targetLang: "hi" | "gu"): Promise<string> {
  if (!text.trim()) return text;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      text
    )}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return text;
    const data = (await res.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
    const joined = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
      .join("");
    return joined || text;
  } catch {
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`translate:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many translation requests." }, { status: 429 });
  }

  const body = (await request.json()) as {
    title?: string;
    description?: string;
    targetLang?: string;
  };

  const targetLang =
    body.targetLang === "hi" || body.targetLang === "hinglish"
      ? "hi"
      : body.targetLang === "gu"
        ? "gu"
        : null;
  if (!targetLang) {
    return NextResponse.json({ error: "Unsupported target language." }, { status: 400 });
  }

  const [translatedTitle, translatedDescription] = await Promise.all([
    body.title ? translateText(body.title, targetLang) : Promise.resolve(""),
    body.description ? translateText(body.description, targetLang) : Promise.resolve(""),
  ]);

  return NextResponse.json({ translatedTitle, translatedDescription });
}
