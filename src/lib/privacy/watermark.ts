import { brandConfig } from "@/config/brand";

/**
 * Compresses an image in the browser and applies a subtle platform watermark.
 * Keeps storage usage low on Supabase Free Tier and discourages unauthorized reuse.
 */
export async function watermarkAndCompressImage(
  file: File,
  maxWidth = 1600
): Promise<Blob> {
  const imageBitmap = await createImageBitmap(file);
  const scale = imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const width = Math.round(imageBitmap.width * scale);
  const height = Math.round(imageBitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close();

  const label = `${brandConfig.shortName} • Verified`;
  const fontSize = Math.max(16, Math.round(width * 0.022));
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;

  // Subtle centered diagonal watermark
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.PI / 6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
  ctx.textAlign = "center";
  ctx.fillText(label, 0, 0);
  ctx.restore();

  // Crisp bottom-right badge
  const pad = Math.round(width * 0.02);
  ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
  const textWidth = ctx.measureText(label).width;
  const boxW = textWidth + 20;
  const boxH = fontSize + 14;
  ctx.fillRect(width - boxW - pad, height - boxH - pad, boxW, boxH);

  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, width - boxW - pad + 10, height - boxH / 2 - pad);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Failed to encode watermarked image."));
        else resolve(blob);
      },
      "image/jpeg",
      0.84
    );
  });
}
