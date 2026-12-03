/**
 * Lightweight in-memory sliding-window rate limiter for server routes.
 * Suitable for single-instance / Vercel serverless warm instances.
 * For multi-region hard guarantees, swap to Upstash Redis later.
 *
 * Never store PII in keys — use hashed IP or opaque ids only.
 */

type Bucket = {
  timestamps: number[];
};

const store = new Map<string, Bucket>();

/** Periodic cleanup so long-lived processes don't leak. */
const MAX_KEYS = 10_000;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

/**
 * @param key - Opaque bucket key (e.g. `share-view:ip:1.2.3.4`)
 * @param limit - Max events in the window
 * @param windowMs - Window size in milliseconds
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  let bucket = store.get(key);
  if (!bucket) {
    if (store.size >= MAX_KEYS) {
      // Drop oldest arbitrary entries under memory pressure
      const first = store.keys().next().value;
      if (first !== undefined) store.delete(first);
    }
    bucket = { timestamps: [] };
    store.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  bucket.timestamps.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    retryAfterSec: 0,
  };
}

/**
 * Best-effort client IP from common proxy headers.
 * Returns a coarse key; never trust for auth — only rate limiting.
 */
export function clientIpKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}
