import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/admin-auth";

export async function POST() {
  const res = NextResponse.json({ loggedOut: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
