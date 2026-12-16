import { NextResponse } from "next/server";
import {
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { upsertUserByEmail } from "@/lib/entitlements-store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/?authError=google_unavailable`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${appUrl}/?authError=google_token_failed`);
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
    };

    if (!profile.email) {
      return NextResponse.redirect(`${appUrl}/?authError=google_no_email`);
    }

    const user = await upsertUserByEmail(profile.email, profile.name);
    const sessionToken = signSessionToken(user.id);
    const res = NextResponse.redirect(`${appUrl}/#analyzer`);
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
      secure: isHttpsRequest(request),
    });
    return res;
  } catch {
    return NextResponse.redirect(`${appUrl}/?authError=google_error`);
  }
}
