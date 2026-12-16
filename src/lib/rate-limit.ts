import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ensureDbReady, isPostgresConfigured } from "@/lib/db";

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

export async function checkAndConsumeRateLimit(options: {
  scope: string;
  identifier: string;
  limit: number;
  windowMs: number;
}): Promise<{
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}> {
  const now = Date.now();
  const hashedId = crypto
    .createHash("sha256")
    .update(options.identifier)
    .digest("hex")
    .slice(0, 16);
  const bucketKey = `${options.scope}:${hashedId}`;

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "SELECT count, reset_at FROM rate_limits WHERE bucket_key = $1 LIMIT 1",
      [bucketKey]
    );
    const row = res.rows[0] as
      | { count: number; reset_at: string }
      | undefined;

    if (!row || Number(row.reset_at) <= now) {
      const resetAt = now + options.windowMs;
      await pool.query(
        `INSERT INTO rate_limits (bucket_key, count, reset_at)
         VALUES ($1, 1, $2)
         ON CONFLICT (bucket_key) DO UPDATE SET count = 1, reset_at = EXCLUDED.reset_at`,
        [bucketKey, resetAt]
      );
      return {
        allowed: true,
        limit: options.limit,
        remaining: Math.max(0, options.limit - 1),
        resetAt,
      };
    }

    const currentCount = Number(row.count);
    const resetAt = Number(row.reset_at);
    if (currentCount >= options.limit) {
      return {
        allowed: false,
        limit: options.limit,
        remaining: 0,
        resetAt,
      };
    }

    const nextCount = currentCount + 1;
    await pool.query(
      "UPDATE rate_limits SET count = $1 WHERE bucket_key = $2",
      [nextCount, bucketKey]
    );
    return {
      allowed: true,
      limit: options.limit,
      remaining: Math.max(0, options.limit - nextCount),
      resetAt,
    };
  }

  const store = readBuckets();
  for (const key of Object.keys(store)) {
    if (store[key].resetAt <= now) {
      delete store[key];
    }
  }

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

export async function purgeExpiredRateLimits(): Promise<number> {
  const now = Date.now();
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "DELETE FROM rate_limits WHERE reset_at <= $1",
      [now]
    );
    return res.rowCount || 0;
  }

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
