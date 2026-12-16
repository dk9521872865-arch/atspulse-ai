import { NextResponse } from "next/server";
import { getCurrentSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getOrdersForUser } from "@/lib/entitlements-store";

export async function GET() {
  const { user, isPro } = await getCurrentSessionUser();
  const orders = user ? await getOrdersForUser(user.id) : [];

  return NextResponse.json({
    user,
    isPro,
    orders,
  });
}

export async function DELETE() {
  const res = NextResponse.json({ signedOut: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
