import { NextResponse } from "next/server";
import { getCurrentSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { deleteUserAndAllData } from "@/lib/entitlements-store";

export async function DELETE() {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    const res = NextResponse.json({ deleted: true, guestCleared: true });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  const summary = await deleteUserAndAllData(user.id);
  const res = NextResponse.json({
    deleted: true,
    ...summary,
  });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
