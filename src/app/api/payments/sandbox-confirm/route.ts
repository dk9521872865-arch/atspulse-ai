import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import { sendPaymentReceiptEmail } from "@/lib/email";
import {
  getOrderByProviderOrderId,
  markOrderPaidAndUpgrade,
} from "@/lib/entitlements-store";

export async function POST(request: Request) {
  if (process.env.VERCEL === "1") {
    return NextResponse.json(
      { error: "Sandbox confirmation is disabled in production." },
      { status: 403 }
    );
  }

  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    providerOrderId?: string;
    paymentMethod?: string;
  } | null;

  const providerOrderId = body?.providerOrderId?.trim() || "";
  if (!providerOrderId) {
    return NextResponse.json(
      { error: "providerOrderId is required." },
      { status: 400 }
    );
  }

  const existingOrder = await getOrderByProviderOrderId(providerOrderId);
  if (
    !existingOrder ||
    existingOrder.userId !== user.id ||
    existingOrder.provider !== "sandbox"
  ) {
    return NextResponse.json(
      { error: "Sandbox order not found for current user." },
      { status: 404 }
    );
  }

  const paymentId = `pay_sbx_${crypto.randomUUID().slice(0, 10)}`;
  const upgraded = await markOrderPaidAndUpgrade(existingOrder.id, paymentId);
  if (!upgraded) {
    return NextResponse.json(
      { error: "Failed to upgrade pass." },
      { status: 500 }
    );
  }

  const { sentViaResend } = upgraded.alreadyPaid
    ? { sentViaResend: false }
    : await sendPaymentReceiptEmail(upgraded.user, upgraded.order);

  return NextResponse.json({
    unlocked: true,
    isPro: true,
    user: upgraded.user,
    order: upgraded.order,
    receiptSentViaResend: sentViaResend,
  });
}
