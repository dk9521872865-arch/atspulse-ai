import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  signAdminToken,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { isHttpsRequest } from "@/lib/auth";
import { checkAndConsumeRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const rate = await checkAndConsumeRateLimit({
    scope: "admin-login",
    identifier: getClientIp(request),
    limit: 8,
    windowMs: 15 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
  } | null;

  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Admin email and password are required." },
      { status: 400 }
    );
  }

  const check = verifyAdminCredentials(email, password);
  if (!check.configured) {
    return NextResponse.json(
      {
        error:
          "Admin credentials are not configured. Add ADMIN_EMAIL and ADMIN_PASSWORD in Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  if (!check.valid) {
    return NextResponse.json(
      { error: "Invalid admin email or password." },
      { status: 401 }
    );
  }

  const token = signAdminToken(check.email);
  const res = NextResponse.json({
    authenticated: true,
    admin: { email: check.email },
  });

  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60,
    secure: isHttpsRequest(request),
  });

  return res;
}
