export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface TokenBucket {
  tokens: number;
  lastRefillMs: number;
}

const buckets = new Map<string, TokenBucket>();
let lastPruneMs = Date.now();
const PRUNE_INTERVAL_MS = 5 * 60 * 1000;
const STALE_BUCKET_MS = 10 * 60 * 1000;

function pruneStaleBuckets(now: number): void {
  if (now - lastPruneMs < PRUNE_INTERVAL_MS) return;
  lastPruneMs = now;
  for (const [key, bucket] of buckets.entries()) {
    if (now - bucket.lastRefillMs > STALE_BUCKET_MS) {
      buckets.delete(key);
    }
  }
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

export function checkRateLimit(
  scope: 'proxy' | 'key_verify',
  ip: string,
  customRpm?: number
): RateLimitResult {
  const defaultRpm =
    scope === 'key_verify'
      ? Number(process.env.KEY_VERIFY_RATE_LIMIT_RPM || 10)
      : Number(process.env.PROXY_RATE_LIMIT_RPM || 30);

  const capacity = Math.max(1, customRpm ?? defaultRpm);
  const refillRatePerMs = capacity / 60_000;
  const now = Date.now();

  pruneStaleBuckets(now);

  const bucketKey = `${scope}:${ip}`;
  let bucket = buckets.get(bucketKey);

  if (!bucket) {
    bucket = { tokens: capacity, lastRefillMs: now };
    buckets.set(bucketKey, bucket);
  } else {
    const elapsed = Math.max(0, now - bucket.lastRefillMs);
    bucket.tokens = Math.min(capacity, bucket.tokens + elapsed * refillRatePerMs);
    bucket.lastRefillMs = now;
  }

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return {
      allowed: true,
      remaining: Math.floor(bucket.tokens),
      retryAfterSeconds: 0,
    };
  }

  const missingTokens = 1 - bucket.tokens;
  const retryAfterMs = missingTokens / refillRatePerMs;
  return {
    allowed: false,
    remaining: 0,
    retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
  };
}

export function resetRateLimiterForTests(): void {
  buckets.clear();
}
