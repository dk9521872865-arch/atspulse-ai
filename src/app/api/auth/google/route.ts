import { NextResponse } from "next/server";
import {
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { isUserEntitled, upsertUserByEmail } from "@/lib/entitlements-store";

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (clientId) {
    const redirectUri = `${appUrl}/api/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      prompt: "select_account",
    });
    return NextResponse.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
    );
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("mode") === "sandbox" && process.env.VERCEL !== "1") {
    const user = await upsertUserByEmail("google.demo@atspulse.ai", "Priya Nair");
    const token = signSessionToken(user.id);
    const res = NextResponse.json({
      user,
      isPro: isUserEntitled(user),
      authMode: "sandbox-google",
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

  return NextResponse.json(
    { error: "Google OAuth client ID is not configured." },
    { status: 501 }
  );
}
