import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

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
      return { users: {}, orders: {}, otps: {}, resumes: {}, guestUploads: {} };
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

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function upsertUserByEmail(email: string, name?: string): UserRecord {
  const cleanEmail = normalizeEmail(email);
  const store = readStore();
  const existing = Object.values(store.users).find(
    (u) => u.email === cleanEmail
  );

  if (existing) {
    if (name && name.trim() && existing.name === existing.email.split("@")[0]) {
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
    name: name?.trim() || cleanEmail.split("@")[0] || "Job Seeker",
    plan: "free",
    passExpiresAt: null,
    updatedAt: new Date().toISOString(),
  };
  store.users[id] = user;
  writeStore(store);
  return user;
}

export function getUserById(userId: string): UserRecord | null {
  const store = readStore();
  return store.users[userId] || null;
}

export function isUserEntitled(user: UserRecord | null): boolean {
  if (!user || user.plan === "free") return false;
  if (!user.passExpiresAt) return true;
  return new Date(user.passExpiresAt).getTime() > Date.now();
}

export function saveOtp(email: string, code: string): void {
  const cleanEmail = normalizeEmail(email);
  const store = readStore();
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  store.otps[cleanEmail] = {
    email: cleanEmail,
    codeHash,
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  writeStore(store);
}

export function verifyStoredOtp(email: string, code: string): boolean {
  const cleanEmail = normalizeEmail(email);
  const store = readStore();
  const record = store.otps[cleanEmail];
  if (!record || record.expiresAt < Date.now()) {
    return false;
  }
  const incomingHash = crypto
    .createHash("sha256")
    .update(code.trim())
    .digest("hex");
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

export function createOrderRecord(input: {
  userId: string;
  email: string;
  tierId: "pass-7d" | "pro-monthly";
  currency: "INR" | "USD";
  amount: number;
  provider: "razorpay" | "stripe" | "sandbox";
  providerOrderId: string;
}): OrderRecord {
  const store = readStore();
  const id = `ord_${crypto.randomUUID().slice(0, 12)}`;
  const receiptId = `RCP-${Date.now().toString(36).toUpperCase()}`;
  const order: OrderRecord = {
    id,
    receiptId,
    userId: input.userId,
    email: normalizeEmail(input.email),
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

export function getOrderByProviderOrderId(
  providerOrderId: string
): OrderRecord | null {
  const store = readStore();
  return (
    Object.values(store.orders).find(
      (o) => o.providerOrderId === providerOrderId
    ) || null
  );
}

export function getOrdersForUser(userId: string): OrderRecord[] {
  const store = readStore();
  return Object.values(store.orders)
    .filter((o) => o.userId === userId && o.status === "paid")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Idempotently marks an order paid and upgrades the user's pass/subscription.
 */
export function markOrderPaidAndUpgrade(
  orderId: string,
  providerPaymentId: string
): { order: OrderRecord; user: UserRecord; alreadyPaid: boolean } | null {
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

export function cancelUserSubscription(userId: string): UserRecord | null {
  const store = readStore();
  const user = store.users[userId];
  if (!user) return null;

  user.subscriptionCancelled = true;
  user.updatedAt = new Date().toISOString();
  store.users[userId] = user;
  writeStore(store);
  return user;
}

export function saveResumeVersion(input: {
  userId: string;
  title: string;
  targetRole: string;
  atsScore: number;
  projectedScore: number | null;
  document: EditableResumeDocument;
}): SavedResumeVersion {
  const store = readStore();
  const id = `res_${crypto.randomUUID().slice(0, 10)}`;
  const record: SavedResumeVersion = {
    id,
    userId: input.userId,
    title: input.title.trim() || "Tailored ATS Resume",
    targetRole: input.targetRole.trim() || "Target Role",
    atsScore: input.atsScore,
    projectedScore: input.projectedScore,
    document: input.document,
    createdAt: new Date().toISOString(),
  };
  store.resumes[id] = record;
  writeStore(store);
  return record;
}

export function getResumeVersionsForUser(userId: string): SavedResumeVersion[] {
  const store = readStore();
  return Object.values(store.resumes)
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function deleteResumeVersion(userId: string, resumeId: string): boolean {
  const store = readStore();
  const existing = store.resumes[resumeId];
  if (!existing || existing.userId !== userId) {
    return false;
  }
  delete store.resumes[resumeId];
  writeStore(store);
  return true;
}

export function recordGuestUploadMetadata(
  fileType: string,
  wordCount: number
): void {
  const store = readStore();
  const now = Date.now();

  // Opportunistically clean up expired guest uploads (24-hour TTL)
  for (const key of Object.keys(store.guestUploads)) {
    if (store.guestUploads[key].expiresAt <= now) {
      delete store.guestUploads[key];
    }
  }

  const id = `gst_${crypto.randomUUID().slice(0, 10)}`;
  store.guestUploads[id] = {
    id,
    fileType,
    wordCount,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + 24 * 60 * 60 * 1000,
  };
  writeStore(store);
}

export function purgeExpiredTempData(): {
  expiredGuestUploads: number;
  expiredOtps: number;
} {
  const store = readStore();
  const now = Date.now();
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

export function deleteUserAndAllData(userId: string): {
  deletedResumes: number;
  deletedOrders: number;
} {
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
