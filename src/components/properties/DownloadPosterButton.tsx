"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { brandConfig } from "@/config/brand";

interface DownloadPosterProps {
  publicListingId: string;
  title: string;
  intentLabel: string;
  categoryLabel: string;
  locality: string;
  city: string;
  priceText: string;
  specsText: string;
  coverPhotoUrl: string | null;
  supportPhone?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = src;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      linesDrawn++;
      if (linesDrawn >= maxLines) {
        ctx.fillText(`${line.slice(0, -1)}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export function DownloadPosterButton(props: DownloadPosterProps) {
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // White canvas base
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, W, H);

      // 1. Top Navy Header (0..170)
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, W, 170);
      ctx.fillStyle = "#9A7B4F";
      ctx.fillRect(0, 166, W, 4);

      try {
        const logo = await loadImage("/brand/logo-mark-transparent.png");
        const logoH = 92;
        const logoW = (logo.width / logo.height) * logoH;
        ctx.drawImage(logo, 52, 39, logoW, logoH);
      } catch {
        // Continue even if logo fails
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 34px Georgia, serif";
      ctx.fillText(brandConfig.name.toUpperCase(), 170, 82);

      ctx.fillStyle = "#E5C99B";
      ctx.font = "500 20px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(brandConfig.tagline, 170, 118);

      // Top-right listing ID pill
      ctx.fillStyle = "rgba(154, 123, 79, 0.25)";
      ctx.fillRect(W - 270, 52, 218, 54);
      ctx.strokeStyle = "#E5C99B";
      ctx.lineWidth = 2;
      ctx.strokeRect(W - 270, 52, 218, 54);
      ctx.fillStyle = "#F4DFB8";
      ctx.font = "bold 22px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(props.publicListingId, W - 161, 87);
      ctx.textAlign = "left";

      // 2. Property Photo Area (170..750)
      const photoY = 170;
      const photoH = 580;
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, photoY, W, photoH);

      if (props.coverPhotoUrl) {
        try {
          const photo = await loadImage(props.coverPhotoUrl);
          const scale = Math.max(W / photo.width, photoH / photo.height);
          const dw = photo.width * scale;
          const dh = photo.height * scale;
          const dx = (W - dw) / 2;
          const dy = photoY + (photoH - dh) / 2;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, photoY, W, photoH);
          ctx.clip();
          ctx.drawImage(photo, dx, dy, dw, dh);
          ctx.restore();
        } catch {
          ctx.fillStyle = "#94A3B8";
          ctx.font = "600 28px 'Segoe UI', Arial, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("Verified Property Listing", W / 2, photoY + photoH / 2);
          ctx.textAlign = "left";
        }
      } else {
        ctx.fillStyle = "#94A3B8";
        ctx.font = "600 28px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Verified Property Listing", W / 2, photoY + photoH / 2);
        ctx.textAlign = "left";
      }

      // Intent & Category badge on photo bottom-left
      const tagText = `${props.intentLabel.toUpperCase()}  •  ${props.categoryLabel.toUpperCase()}`;
      ctx.font = "bold 22px 'Segoe UI', Arial, sans-serif";
      const tagW = Math.min(W - 104, ctx.measureText(tagText).width + 52);
      ctx.fillStyle = "#9A7B4F";
      ctx.fillRect(52, photoY + photoH - 72, tagW, 48);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(tagText, 78, photoY + photoH - 40);

      // 3. Property Details Section (750..1170)
      let y = 825;
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 46px 'Segoe UI', Arial, sans-serif";
      y = drawWrappedText(ctx, props.title, 52, y, W - 104, 58, 2);

      y += 14;
      ctx.fillStyle = "#475569";
      ctx.font = "600 28px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`${props.locality}, ${props.city}`, 52, y);

      y += 58;
      // Price Box
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(52, y - 42, W - 104, 118);
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 2;
      ctx.strokeRect(52, y - 42, W - 104, 118);

      ctx.fillStyle = "#9A7B4F";
      ctx.font = "bold 46px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(props.priceText, 82, y + 18);

      if (props.specsText) {
        ctx.fillStyle = "#334155";
        ctx.font = "500 24px 'Segoe UI', Arial, sans-serif";
        ctx.fillText(props.specsText, 82, y + 58);
      }

      // 4. Bottom Support & Privacy Footer (1170..1350)
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 1170, W, 180);
      ctx.fillStyle = "#9A7B4F";
      ctx.fillRect(0, 1170, W, 5);

      ctx.fillStyle = "#E5C99B";
      ctx.font = "bold 22px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("ZERO SPAM CALLS  •  ADMIN SCREENED ENQUIRIES", 52, 1222);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 34px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(
        `Call / WhatsApp: ${props.supportPhone || brandConfig.supportPhone}`,
        52,
        1274
      );

      ctx.fillStyle = "#CBD5E1";
      ctx.font = "500 22px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("https://royalestateconnect.vercel.app", 52, 1316);

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `REX-Poster-${props.publicListingId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={generating}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
    >
      <Download className="h-3.5 w-3.5 text-[#9A7B4F]" />
      <span>{generating ? "Creating Poster..." : "Download Poster"}</span>
    </button>
  );
}
