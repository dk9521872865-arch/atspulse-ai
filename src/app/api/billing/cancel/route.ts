import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import { cancelUserSubscription } from "@/lib/entitlements-store";

export async function POST() {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.plan !== "pro-monthly") {
    return NextResponse.json(
      { error: "Only recurring Pro Monthly subscriptions can be cancelled." },
      { status: 400 }
    );
  }

  const updated = await cancelUserSubscription(user.id);
  if (!updated) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    cancelled: true,
    user: updated,
  });
}
