import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  getUserById,
  isUserEntitled,
  type UserRecord,
} from "@/lib/entitlements-store";

export const SESSION_COOKIE_NAME = "atspulse_session";

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  return proto === "https" || request.url.startsWith("https://");
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "atspulse-local-dev-secret-change-in-production"
  );
}

export function signSessionToken(userId: string): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { userId?: string; exp?: number };
    if (!parsed.userId || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { userId: parsed.userId };
  } catch {
    return null;
  }
}

export async function getCurrentSessionUser(): Promise<{
  user: UserRecord | null;
  isPro: boolean;
}> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return { user: null, isPro: false };

  const verified = verifySessionToken(rawToken);
  if (!verified) return { user: null, isPro: false };

  const user = await getUserById(verified.userId);
  return {
    user,
    isPro: isUserEntitled(user),
  };
}
