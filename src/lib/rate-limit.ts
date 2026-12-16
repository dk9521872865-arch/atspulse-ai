import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

interface BucketRecord {
  count: number;
  resetAt: number;
}

type RateLimitStore = Record<string, BucketRecord>;

const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.VERCEL
    ? "/tmp/atspulse-data"
    : path.join(process.cwd(), "data"));
const STORE_PATH = path.join(DATA_DIR, "atspulse-ratelimit.json");

function readBuckets(): RateLimitStore {
  try {
    if (!fs.existsSync(STORE_PATH)) return {};
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as RateLimitStore;
  } catch {
    return {};
  }
}

function writeBuckets(store: RateLimitStore): void {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export function checkAndConsumeRateLimit(options: {
  scope: string;
  identifier: string;
  limit: number;
  windowMs: number;
}): {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
} {
  const now = Date.now();
  const store = readBuckets();

  // Prune expired buckets opportunistically
  for (const key of Object.keys(store)) {
    if (store[key].resetAt <= now) {
      delete store[key];
    }
  }

  const hashedId = crypto
    .createHash("sha256")
    .update(options.identifier)
    .digest("hex")
    .slice(0, 16);
  const bucketKey = `${options.scope}:${hashedId}`;

  const existing = store[bucketKey];
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + options.windowMs;
    store[bucketKey] = { count: 1, resetAt };
    writeBuckets(store);
    return {
      allowed: true,
      limit: options.limit,
      remaining: Math.max(0, options.limit - 1),
      resetAt,
    };
  }

  if (existing.count >= options.limit) {
    return {
      allowed: false,
      limit: options.limit,
      remaining: 0,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;
  store[bucketKey] = existing;
  writeBuckets(store);

  return {
    allowed: true,
    limit: options.limit,
    remaining: Math.max(0, options.limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function purgeExpiredRateLimits(): number {
  const now = Date.now();
  const store = readBuckets();
  let removed = 0;
  for (const key of Object.keys(store)) {
    if (store[key].resetAt <= now) {
      delete store[key];
      removed += 1;
    }
  }
  if (removed > 0) writeBuckets(store);
  return removed;
}
