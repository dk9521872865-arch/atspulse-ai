import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendOtpEmail } from "@/lib/email";
import { normalizeEmail, saveOtp } from "@/lib/entitlements-store";
import { checkAndConsumeRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
  } | null;

  const rawEmail = typeof body?.email === "string" ? body.email : "";
  const email = normalizeEmail(rawEmail);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const rate = await checkAndConsumeRateLimit({
    scope: "otp-send",
    identifier: `${getClientIp(request)}:${email}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait 15 minutes and try again." },
      { status: 429 }
    );
  }

  const code = String(crypto.randomInt(100000, 999999));
  await saveOtp(email, code);

  const { sentViaResend } = await sendOtpEmail(email, code);

  return NextResponse.json({
    sent: true,
    deliveryMode: sentViaResend ? "resend" : "dev-preview",
    devOtpHint: sentViaResend ? undefined : code,
  });
}
