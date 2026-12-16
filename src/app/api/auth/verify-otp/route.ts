import { NextResponse } from "next/server";
import {
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import {
  isUserEntitled,
  normalizeEmail,
  upsertUserByEmail,
  verifyStoredOtp,
} from "@/lib/entitlements-store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    code?: unknown;
    name?: unknown;
  } | null;

  const email =
    typeof body?.email === "string" ? normalizeEmail(body.email) : "";
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : undefined;

  if (!email || !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: "Valid email and 6-digit OTP code are required." },
      { status: 400 }
    );
  }

  const valid = await verifyStoredOtp(email, code);
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid or expired OTP code. Please request a new one." },
      { status: 401 }
    );
  }

  const user = await upsertUserByEmail(email, name);
  const token = signSessionToken(user.id);

  const res = NextResponse.json({
    user,
    isPro: isUserEntitled(user),
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
    secure: isHttpsRequest(request),
  });
  return res;
}
