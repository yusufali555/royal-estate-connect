"use client";

import { detectContactLeakage, type LeakageFlag } from "@/lib/privacy/leakageCheck";

const PHOTO_SCAN_TIMEOUT_MS = 7000;

/**
 * Scans an uploaded image file on-device using Tesseract.js OCR
 * to detect phone numbers, emails, or social links inside the photo.
 * Times out safely after 7s so uploads never hang on slow mobile devices.
 */
export async function scanPhotoForLeakage(
  file: File,
  photoIndex: number
): Promise<LeakageFlag[]> {
  const fieldName = `photo_${photoIndex + 1}`;
  let worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>> | null =
    null;

  try {
    const { createWorker } = await import("tesseract.js");
    const scanPromise = (async () => {
      worker = await createWorker("eng");
      const {
        data: { text },
      } = await worker.recognize(file);
      return detectContactLeakage({ [fieldName]: text });
    })();

    const timeoutPromise = new Promise<LeakageFlag[]>((resolve) => {
      window.setTimeout(() => resolve([]), PHOTO_SCAN_TIMEOUT_MS);
    });

    return await Promise.race([scanPromise, timeoutPromise]);
  } catch {
    return [];
  } finally {
    if (worker) {
      try {
        await (worker as { terminate: () => Promise<unknown> }).terminate();
      } catch {
        // Ignore worker cleanup error
      }
    }
  }
}
