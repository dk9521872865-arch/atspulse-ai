import { Pool } from "pg";

declare global {
  var __atspulsePgPool: Pool | undefined;
  var __atspulseSchemaInit: Promise<void> | undefined;
}

export function getDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
  return url.trim() || null;
}

export function isPostgresConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

export function getPool(): Pool {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalThis.__atspulsePgPool) {
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");

    globalThis.__atspulsePgPool = new Pool({
      connectionString,
      max: 5,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }

  return globalThis.__atspulsePgPool;
}

export async function ensureDbReady(): Promise<Pool> {
  const pool = getPool();

  if (!globalThis.__atspulseSchemaInit) {
    globalThis.__atspulseSchemaInit = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          plan TEXT NOT NULL DEFAULT 'free',
          pass_expires_at TIMESTAMPTZ,
          subscription_cancelled BOOLEAN NOT NULL DEFAULT FALSE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          receipt_id TEXT NOT NULL,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          email TEXT NOT NULL,
          tier_id TEXT NOT NULL,
          currency TEXT NOT NULL,
          amount INTEGER NOT NULL,
          provider TEXT NOT NULL,
          provider_order_id TEXT NOT NULL,
          provider_payment_id TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          paid_at TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_orders_provider_order_id
          ON orders(provider_order_id);
        CREATE INDEX IF NOT EXISTS idx_orders_user_id
          ON orders(user_id);

        CREATE TABLE IF NOT EXISTS otp_codes (
          email TEXT PRIMARY KEY,
          code_hash TEXT NOT NULL,
          expires_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS saved_resumes (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          target_role TEXT NOT NULL,
          ats_score INTEGER NOT NULL,
          projected_score INTEGER,
          document_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_saved_resumes_user_id
          ON saved_resumes(user_id);

        CREATE TABLE IF NOT EXISTS guest_uploads (
          id TEXT PRIMARY KEY,
          file_type TEXT NOT NULL,
          word_count INTEGER NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS rate_limits (
          bucket_key TEXT PRIMARY KEY,
          count INTEGER NOT NULL,
          reset_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS funnel_events (
          event_name TEXT PRIMARY KEY,
          count INTEGER NOT NULL DEFAULT 0
        );
      `);
    })().catch((err) => {
      globalThis.__atspulseSchemaInit = undefined;
      throw err;
    });
  }

  await globalThis.__atspulseSchemaInit;
  return pool;
}
