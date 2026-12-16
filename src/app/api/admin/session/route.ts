import { NextResponse } from "next/server";
import {
  getAdminCredentialsConfig,
  getCurrentAdmin,
} from "@/lib/admin-auth";

export async function GET() {
  const admin = await getCurrentAdmin();
  const cfg = getAdminCredentialsConfig();

  return NextResponse.json({
    authenticated: Boolean(admin),
    admin,
    configStatus: {
      configured: cfg.configured,
      isLocalFallback: cfg.isLocalFallback,
    },
  });
}
