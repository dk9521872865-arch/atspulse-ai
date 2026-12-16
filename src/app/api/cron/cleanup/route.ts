import { NextResponse } from "next/server";
import { purgeExpiredTempData } from "@/lib/entitlements-store";
import { purgeExpiredRateLimits } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const storeCleanup = await purgeExpiredTempData();
  const expiredRateLimitBuckets = await purgeExpiredRateLimits();

  return NextResponse.json({
    ok: true,
    ...storeCleanup,
    expiredRateLimitBuckets,
    ranAt: new Date().toISOString(),
  });
}
