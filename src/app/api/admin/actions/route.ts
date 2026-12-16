import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import {
  adminDeleteResumeById,
  adminSetUserPlan,
  type PlanId,
} from "@/lib/entitlements-store";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    action?: string;
    userId?: string;
    plan?: PlanId;
    resumeId?: string;
  } | null;

  if (body?.action === "set_plan" && body.userId) {
    const plan =
      body.plan === "free" ||
      body.plan === "pass-7d" ||
      body.plan === "pro-monthly"
        ? body.plan
        : null;
    if (!plan) {
      return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
    }
    const updatedUser = await adminSetUserPlan(body.userId, plan);
    if (!updatedUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, user: updatedUser });
  }

  if (body?.action === "delete_resume" && body.resumeId) {
    const deleted = await adminDeleteResumeById(body.resumeId);
    if (!deleted) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported admin action." }, { status: 400 });
}
