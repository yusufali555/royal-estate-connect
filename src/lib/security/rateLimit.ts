interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * In-memory sliding-window rate limiter per serverless instance.
 */
export function checkRateLimit(
  keyOrParams: string | { key: string; limit: number; windowMs: number },
  limitArg?: number,
  windowMsArg?: number
): { allowed: boolean; remaining: number } {
  const key =
    typeof keyOrParams === "string" ? keyOrParams : keyOrParams.key;
  const limit =
    typeof keyOrParams === "string" ? (limitArg ?? 10) : keyOrParams.limit;
  const windowMs =
    typeof keyOrParams === "string"
      ? (windowMsArg ?? 60_000)
      : keyOrParams.windowMs;

  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = buckets.get(key)?.timestamps ?? [];
  const recent = existing.filter((ts) => ts > cutoff);

  if (recent.length >= limit) {
    buckets.set(key, { timestamps: recent });
    return { allowed: false, remaining: 0 };
  }

  recent.push(now);
  buckets.set(key, { timestamps: recent });

  // Prevent unbounded map growth across long-lived processes
  if (buckets.size > 5000) {
    const firstKey = buckets.keys().next().value;
    if (firstKey) buckets.delete(firstKey);
  }

  return { allowed: true, remaining: Math.max(0, limit - recent.length) };
}
