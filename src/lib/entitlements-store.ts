import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ensureDbReady, isPostgresConfigured } from "@/lib/db";
import type { EditableResumeDocument } from "@/lib/resume-document";

export type PlanId = "free" | "pass-7d" | "pro-monthly";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  plan: PlanId;
  passExpiresAt: string | null;
  subscriptionCancelled?: boolean;
  updatedAt: string;
}

export interface SavedResumeVersion {
  id: string;
  userId: string;
  title: string;
  targetRole: string;
  atsScore: number;
  projectedScore: number | null;
  document: EditableResumeDocument;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  receiptId: string;
  userId: string;
  email: string;
  tierId: "pass-7d" | "pro-monthly";
  currency: "INR" | "USD";
  amount: number;
  provider: "razorpay" | "stripe" | "sandbox";
  providerOrderId: string;
  providerPaymentId: string | null;
  status: "pending" | "paid";
  createdAt: string;
  paidAt: string | null;
}

interface OtpRecord {
  email: string;
  codeHash: string;
  expiresAt: number;
}

export interface GuestUploadRecord {
  id: string;
  fileType: string;
  wordCount: number;
  createdAt: string;
  expiresAt: number;
}

interface StoreShape {
  users: Record<string, UserRecord>;
  orders: Record<string, OrderRecord>;
  otps: Record<string, OtpRecord>;
  resumes: Record<string, SavedResumeVersion>;
  guestUploads: Record<string, GuestUploadRecord>;
}

const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.VERCEL
    ? "/tmp/atspulse-data"
    : path.join(process.cwd(), "data"));
const STORE_PATH = path.join(DATA_DIR, "atspulse-db.json");

function readStore(): StoreShape {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return {
        users: {},
        orders: {},
        otps: {},
        resumes: {},
        guestUploads: {},
      };
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      users: parsed.users || {},
      orders: parsed.orders || {},
      otps: parsed.otps || {},
      resumes: parsed.resumes || {},
      guestUploads: parsed.guestUploads || {},
    };
  } catch {
    return { users: {}, orders: {}, otps: {}, resumes: {}, guestUploads: {} };
  }
}

function writeStore(store: StoreShape): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

function mapPgUser(row: Record<string, unknown>): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    plan: (row.plan as PlanId) || "free",
    passExpiresAt: row.pass_expires_at
      ? new Date(String(row.pass_expires_at)).toISOString()
      : null,
    subscriptionCancelled: Boolean(row.subscription_cancelled),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

function mapPgOrder(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.id),
    receiptId: String(row.receipt_id),
    userId: String(row.user_id),
    email: String(row.email),
    tierId: row.tier_id as "pass-7d" | "pro-monthly",
    currency: row.currency as "INR" | "USD",
    amount: Number(row.amount),
    provider: row.provider as "razorpay" | "stripe" | "sandbox",
    providerOrderId: String(row.provider_order_id),
    providerPaymentId: row.provider_payment_id
      ? String(row.provider_payment_id)
      : null,
    status: row.status as "pending" | "paid",
    createdAt: new Date(String(row.created_at)).toISOString(),
    paidAt: row.paid_at ? new Date(String(row.paid_at)).toISOString() : null,
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isUserEntitled(user: UserRecord | null): boolean {
  if (!user || user.plan === "free") return false;
  if (!user.passExpiresAt) return true;
  return new Date(user.passExpiresAt).getTime() > Date.now();
}

export async function upsertUserByEmail(
  email: string,
  name?: string
): Promise<UserRecord> {
  const cleanEmail = normalizeEmail(email);
  const fallbackName = cleanEmail.split("@")[0] || "Job Seeker";
  const resolvedName = name?.trim() || fallbackName;

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const existing = await pool.query(
      "SELECT * FROM users WHERE email = $1 LIMIT 1",
      [cleanEmail]
    );
    if (existing.rows[0]) {
      const user = mapPgUser(existing.rows[0]);
      if (name && name.trim() && user.name === fallbackName) {
        const updated = await pool.query(
          "UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
          [name.trim(), user.id]
        );
        return mapPgUser(updated.rows[0]);
      }
      return user;
    }

    const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
    const inserted = await pool.query(
      "INSERT INTO users (id, email, name, plan, updated_at) VALUES ($1, $2, $3, 'free', NOW()) RETURNING *",
      [id, cleanEmail, resolvedName]
    );
    return mapPgUser(inserted.rows[0]);
  }

  const store = readStore();
  const existing = Object.values(store.users).find(
    (u) => u.email === cleanEmail
  );

  if (existing) {
    if (name && name.trim() && existing.name === fallbackName) {
      existing.name = name.trim();
      existing.updatedAt = new Date().toISOString();
      store.users[existing.id] = existing;
      writeStore(store);
    }
    return existing;
  }

  const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
  const user: UserRecord = {
    id,
    email: cleanEmail,
    name: resolvedName,
    plan: "free",
    passExpiresAt: null,
    updatedAt: new Date().toISOString(),
  };
  store.users[id] = user;
  writeStore(store);
  return user;
}

export async function getUserById(userId: string): Promise<UserRecord | null> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query("SELECT * FROM users WHERE id = $1 LIMIT 1", [
      userId,
    ]);
    return res.rows[0] ? mapPgUser(res.rows[0]) : null;
  }

  const store = readStore();
  return store.users[userId] || null;
}

export async function saveOtp(email: string, code: string): Promise<void> {
  const cleanEmail = normalizeEmail(email);
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  const expiresAt = Date.now() + 10 * 60 * 1000;

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    await pool.query(
      `INSERT INTO otp_codes (email, code_hash, expires_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at`,
      [cleanEmail, codeHash, expiresAt]
    );
    return;
  }

  const store = readStore();
  store.otps[cleanEmail] = { email: cleanEmail, codeHash, expiresAt };
  writeStore(store);
}

export async function verifyStoredOtp(
  email: string,
  code: string
): Promise<boolean> {
  const cleanEmail = normalizeEmail(email);
  const incomingHash = crypto
    .createHash("sha256")
    .update(code.trim())
    .digest("hex");

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "SELECT code_hash, expires_at FROM otp_codes WHERE email = $1 LIMIT 1",
      [cleanEmail]
    );
    const row = res.rows[0] as
      | { code_hash: string; expires_at: string }
      | undefined;
    if (!row || Number(row.expires_at) < Date.now()) {
      return false;
    }
    const isValid = crypto.timingSafeEqual(
      Buffer.from(row.code_hash, "hex"),
      Buffer.from(incomingHash, "hex")
    );
    if (isValid) {
      await pool.query("DELETE FROM otp_codes WHERE email = $1", [cleanEmail]);
    }
    return isValid;
  }

  const store = readStore();
  const record = store.otps[cleanEmail];
  if (!record || record.expiresAt < Date.now()) {
    return false;
  }
  const isValid = crypto.timingSafeEqual(
    Buffer.from(record.codeHash, "hex"),
    Buffer.from(incomingHash, "hex")
  );
  if (isValid) {
    delete store.otps[cleanEmail];
    writeStore(store);
  }
  return isValid;
}

export async function createOrderRecord(input: {
  userId: string;
  email: string;
  tierId: "pass-7d" | "pro-monthly";
  currency: "INR" | "USD";
  amount: number;
  provider: "razorpay" | "stripe" | "sandbox";
  providerOrderId: string;
}): Promise<OrderRecord> {
  const id = `ord_${crypto.randomUUID().slice(0, 12)}`;
  const receiptId = `RCP-${Date.now().toString(36).toUpperCase()}`;
  const cleanEmail = normalizeEmail(input.email);

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      `INSERT INTO orders (id, receipt_id, user_id, email, tier_id, currency, amount, provider, provider_order_id, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', NOW())
       RETURNING *`,
      [
        id,
        receiptId,
        input.userId,
        cleanEmail,
        input.tierId,
        input.currency,
        input.amount,
        input.provider,
        input.providerOrderId,
      ]
    );
    return mapPgOrder(res.rows[0]);
  }

  const store = readStore();
  const order: OrderRecord = {
    id,
    receiptId,
    userId: input.userId,
    email: cleanEmail,
    tierId: input.tierId,
    currency: input.currency,
    amount: input.amount,
    provider: input.provider,
    providerOrderId: input.providerOrderId,
    providerPaymentId: null,
    status: "pending",
    createdAt: new Date().toISOString(),
    paidAt: null,
  };
  store.orders[id] = order;
  writeStore(store);
  return order;
}

export async function getOrderByProviderOrderId(
  providerOrderId: string
): Promise<OrderRecord | null> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "SELECT * FROM orders WHERE provider_order_id = $1 LIMIT 1",
      [providerOrderId]
    );
    return res.rows[0] ? mapPgOrder(res.rows[0]) : null;
  }

  const store = readStore();
  return (
    Object.values(store.orders).find(
      (o) => o.providerOrderId === providerOrderId
    ) || null
  );
}

export async function getOrdersForUser(userId: string): Promise<OrderRecord[]> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "SELECT * FROM orders WHERE user_id = $1 AND status = 'paid' ORDER BY created_at DESC",
      [userId]
    );
    return res.rows.map(mapPgOrder);
  }

  const store = readStore();
  return Object.values(store.orders)
    .filter((o) => o.userId === userId && o.status === "paid")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Idempotently marks an order paid and upgrades the user's pass/subscription.
 */
export async function markOrderPaidAndUpgrade(
  orderId: string,
  providerPaymentId: string
): Promise<{ order: OrderRecord; user: UserRecord; alreadyPaid: boolean } | null> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const orderRes = await client.query(
        "SELECT * FROM orders WHERE id = $1 FOR UPDATE",
        [orderId]
      );
      if (!orderRes.rows[0]) {
        await client.query("ROLLBACK");
        return null;
      }
      const existingOrder = mapPgOrder(orderRes.rows[0]);
      if (existingOrder.status === "paid") {
        const userRes = await client.query(
          "SELECT * FROM users WHERE id = $1 LIMIT 1",
          [existingOrder.userId]
        );
        await client.query("COMMIT");
        if (!userRes.rows[0]) return null;
        return {
          order: existingOrder,
          user: mapPgUser(userRes.rows[0]),
          alreadyPaid: true,
        };
      }

      const updatedOrderRes = await client.query(
        "UPDATE orders SET status = 'paid', provider_payment_id = $1, paid_at = NOW() WHERE id = $2 RETURNING *",
        [providerPaymentId, orderId]
      );
      const days = existingOrder.tierId === "pass-7d" ? 7 : 30;
      const expiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      const updatedUserRes = await client.query(
        "UPDATE users SET plan = $1, pass_expires_at = $2, subscription_cancelled = FALSE, updated_at = NOW() WHERE id = $3 RETURNING *",
        [existingOrder.tierId, expiry.toISOString(), existingOrder.userId]
      );

      await client.query("COMMIT");
      if (!updatedUserRes.rows[0]) return null;

      return {
        order: mapPgOrder(updatedOrderRes.rows[0]),
        user: mapPgUser(updatedUserRes.rows[0]),
        alreadyPaid: false,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  const store = readStore();
  const order = store.orders[orderId];
  if (!order) return null;

  const user = store.users[order.userId];
  if (!user) return null;

  if (order.status === "paid") {
    return { order, user, alreadyPaid: true };
  }

  order.status = "paid";
  order.providerPaymentId = providerPaymentId;
  order.paidAt = new Date().toISOString();

  const days = order.tierId === "pass-7d" ? 7 : 30;
  const expiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  user.plan = order.tierId;
  user.passExpiresAt = expiry.toISOString();
  user.subscriptionCancelled = false;
  user.updatedAt = new Date().toISOString();

  store.orders[order.id] = order;
  store.users[user.id] = user;
  writeStore(store);

  return { order, user, alreadyPaid: false };
}

export async function cancelUserSubscription(
  userId: string
): Promise<UserRecord | null> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "UPDATE users SET subscription_cancelled = TRUE, updated_at = NOW() WHERE id = $1 RETURNING *",
      [userId]
    );
    return res.rows[0] ? mapPgUser(res.rows[0]) : null;
  }

  const store = readStore();
  const user = store.users[userId];
  if (!user) return null;

  user.subscriptionCancelled = true;
  user.updatedAt = new Date().toISOString();
  store.users[userId] = user;
  writeStore(store);
  return user;
}

export async function saveResumeVersion(input: {
  userId: string;
  title: string;
  targetRole: string;
  atsScore: number;
  projectedScore: number | null;
  document: EditableResumeDocument;
}): Promise<SavedResumeVersion> {
  const id = `res_${crypto.randomUUID().slice(0, 10)}`;
  const title = input.title.trim() || "Tailored ATS Resume";
  const targetRole = input.targetRole.trim() || "Target Role";

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      `INSERT INTO saved_resumes (id, user_id, title, target_role, ats_score, projected_score, document_json, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, NOW())
       RETURNING *`,
      [
        id,
        input.userId,
        title,
        targetRole,
        input.atsScore,
        input.projectedScore,
        JSON.stringify(input.document),
      ]
    );
    const row = res.rows[0];
    return {
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      targetRole: String(row.target_role),
      atsScore: Number(row.ats_score),
      projectedScore:
        row.projected_score !== null ? Number(row.projected_score) : null,
      document: row.document_json as EditableResumeDocument,
      createdAt: new Date(String(row.created_at)).toISOString(),
    };
  }

  const store = readStore();
  const record: SavedResumeVersion = {
    id,
    userId: input.userId,
    title,
    targetRole,
    atsScore: input.atsScore,
    projectedScore: input.projectedScore,
    document: input.document,
    createdAt: new Date().toISOString(),
  };
  store.resumes[id] = record;
  writeStore(store);
  return record;
}

export async function getResumeVersionsForUser(
  userId: string
): Promise<SavedResumeVersion[]> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "SELECT * FROM saved_resumes WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    return res.rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      targetRole: String(row.target_role),
      atsScore: Number(row.ats_score),
      projectedScore:
        row.projected_score !== null ? Number(row.projected_score) : null,
      document: row.document_json as EditableResumeDocument,
      createdAt: new Date(String(row.created_at)).toISOString(),
    }));
  }

  const store = readStore();
  return Object.values(store.resumes)
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteResumeVersion(
  userId: string,
  resumeId: string
): Promise<boolean> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "DELETE FROM saved_resumes WHERE id = $1 AND user_id = $2",
      [resumeId, userId]
    );
    return (res.rowCount || 0) > 0;
  }

  const store = readStore();
  const existing = store.resumes[resumeId];
  if (!existing || existing.userId !== userId) {
    return false;
  }
  delete store.resumes[resumeId];
  writeStore(store);
  return true;
}

export async function recordGuestUploadMetadata(
  fileType: string,
  wordCount: number
): Promise<void> {
  const now = Date.now();
  const id = `gst_${crypto.randomUUID().slice(0, 10)}`;
  const expiresAt = now + 24 * 60 * 60 * 1000;

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    await pool.query("DELETE FROM guest_uploads WHERE expires_at <= $1", [now]);
    await pool.query(
      "INSERT INTO guest_uploads (id, file_type, word_count, created_at, expires_at) VALUES ($1, $2, $3, NOW(), $4)",
      [id, fileType, wordCount, expiresAt]
    );
    return;
  }

  const store = readStore();
  for (const key of Object.keys(store.guestUploads)) {
    if (store.guestUploads[key].expiresAt <= now) {
      delete store.guestUploads[key];
    }
  }

  store.guestUploads[id] = {
    id,
    fileType,
    wordCount,
    createdAt: new Date(now).toISOString(),
    expiresAt,
  };
  writeStore(store);
}

export async function purgeExpiredTempData(): Promise<{
  expiredGuestUploads: number;
  expiredOtps: number;
}> {
  const now = Date.now();

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const gst = await pool.query(
      "DELETE FROM guest_uploads WHERE expires_at <= $1",
      [now]
    );
    const otps = await pool.query(
      "DELETE FROM otp_codes WHERE expires_at <= $1",
      [now]
    );
    return {
      expiredGuestUploads: gst.rowCount || 0,
      expiredOtps: otps.rowCount || 0,
    };
  }

  const store = readStore();
  let expiredGuestUploads = 0;
  let expiredOtps = 0;

  for (const key of Object.keys(store.guestUploads)) {
    if (store.guestUploads[key].expiresAt <= now) {
      delete store.guestUploads[key];
      expiredGuestUploads += 1;
    }
  }

  for (const key of Object.keys(store.otps)) {
    if (store.otps[key].expiresAt <= now) {
      delete store.otps[key];
      expiredOtps += 1;
    }
  }

  if (expiredGuestUploads > 0 || expiredOtps > 0) {
    writeStore(store);
  }

  return { expiredGuestUploads, expiredOtps };
}

export async function deleteUserAndAllData(userId: string): Promise<{
  deletedResumes: number;
  deletedOrders: number;
}> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const userRes = await pool.query(
      "SELECT email FROM users WHERE id = $1 LIMIT 1",
      [userId]
    );
    const resumesRes = await pool.query(
      "DELETE FROM saved_resumes WHERE user_id = $1",
      [userId]
    );
    const ordersRes = await pool.query(
      "DELETE FROM orders WHERE user_id = $1",
      [userId]
    );
    if (userRes.rows[0]?.email) {
      await pool.query("DELETE FROM otp_codes WHERE email = $1", [
        String(userRes.rows[0].email),
      ]);
    }
    await pool.query("DELETE FROM users WHERE id = $1", [userId]);

    return {
      deletedResumes: resumesRes.rowCount || 0,
      deletedOrders: ordersRes.rowCount || 0,
    };
  }

  const store = readStore();
  const user = store.users[userId];
  let deletedResumes = 0;
  let deletedOrders = 0;

  for (const key of Object.keys(store.resumes)) {
    if (store.resumes[key].userId === userId) {
      delete store.resumes[key];
      deletedResumes += 1;
    }
  }

  for (const key of Object.keys(store.orders)) {
    if (store.orders[key].userId === userId) {
      delete store.orders[key];
      deletedOrders += 1;
    }
  }

  if (user) {
    delete store.otps[user.email];
    delete store.users[userId];
  }

  writeStore(store);
  return { deletedResumes, deletedOrders };
}

export interface AdminOverviewData {
  users: UserRecord[];
  orders: OrderRecord[];
  resumes: SavedResumeVersion[];
}

export async function getAdminOverviewData(): Promise<AdminOverviewData> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const [usersRes, ordersRes, resumesRes] = await Promise.all([
      pool.query("SELECT * FROM users ORDER BY updated_at DESC"),
      pool.query("SELECT * FROM orders ORDER BY created_at DESC"),
      pool.query("SELECT * FROM saved_resumes ORDER BY created_at DESC"),
    ]);

    return {
      users: usersRes.rows.map(mapPgUser),
      orders: ordersRes.rows.map(mapPgOrder),
      resumes: resumesRes.rows.map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        title: String(row.title),
        targetRole: String(row.target_role),
        atsScore: Number(row.ats_score),
        projectedScore:
          row.projected_score !== null ? Number(row.projected_score) : null,
        document: row.document_json as EditableResumeDocument,
        createdAt: new Date(String(row.created_at)).toISOString(),
      })),
    };
  }

  const store = readStore();
  return {
    users: Object.values(store.users).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    ),
    orders: Object.values(store.orders).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    ),
    resumes: Object.values(store.resumes).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    ),
  };
}

export async function adminSetUserPlan(
  userId: string,
  plan: PlanId
): Promise<UserRecord | null> {
  const passExpiresAt =
    plan === "free"
      ? null
      : new Date(
          Date.now() + (plan === "pass-7d" ? 7 : 30) * 24 * 60 * 60 * 1000
        ).toISOString();

  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "UPDATE users SET plan = $1, pass_expires_at = $2, subscription_cancelled = FALSE, updated_at = NOW() WHERE id = $3 RETURNING *",
      [plan, passExpiresAt, userId]
    );
    return res.rows[0] ? mapPgUser(res.rows[0]) : null;
  }

  const store = readStore();
  const user = store.users[userId];
  if (!user) return null;

  user.plan = plan;
  user.passExpiresAt = passExpiresAt;
  user.subscriptionCancelled = false;
  user.updatedAt = new Date().toISOString();
  store.users[userId] = user;
  writeStore(store);
  return user;
}

export async function adminDeleteResumeById(resumeId: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query("DELETE FROM saved_resumes WHERE id = $1", [
      resumeId,
    ]);
    return (res.rowCount || 0) > 0;
  }

  const store = readStore();
  if (!store.resumes[resumeId]) return false;
  delete store.resumes[resumeId];
  writeStore(store);
  return true;
}

export async function getSavedResumeById(
  resumeId: string
): Promise<SavedResumeVersion | null> {
  if (isPostgresConfigured()) {
    const pool = await ensureDbReady();
    const res = await pool.query(
      "SELECT * FROM saved_resumes WHERE id = $1 LIMIT 1",
      [resumeId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      targetRole: String(row.target_role),
      atsScore: Number(row.ats_score),
      projectedScore:
        row.projected_score !== null ? Number(row.projected_score) : null,
      document: row.document_json as EditableResumeDocument,
      createdAt: new Date(String(row.created_at)).toISOString(),
    };
  }

  const store = readStore();
  return store.resumes[resumeId] || null;
}
