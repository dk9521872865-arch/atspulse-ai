import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import { sendPaymentReceiptEmail } from "@/lib/email";
import {
  getOrderByProviderOrderId,
  markOrderPaidAndUpgrade,
} from "@/lib/entitlements-store";

export async function POST(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Razorpay secret is not configured." },
      { status: 500 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  } | null;

  const orderId = body?.razorpay_order_id?.trim() || "";
  const paymentId = body?.razorpay_payment_id?.trim() || "";
  const signature = body?.razorpay_signature?.trim() || "";

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      { error: "Missing Razorpay payment signature fields." },
      { status: 400 }
    );
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return NextResponse.json(
      { error: "Invalid payment signature." },
      { status: 400 }
    );
  }

  const existingOrder = await getOrderByProviderOrderId(orderId);
  if (!existingOrder || existingOrder.userId !== user.id) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const upgraded = await markOrderPaidAndUpgrade(existingOrder.id, paymentId);
  if (!upgraded) {
    return NextResponse.json(
      { error: "Unable to upgrade user account." },
      { status: 500 }
    );
  }

  if (!upgraded.alreadyPaid) {
    await sendPaymentReceiptEmail(upgraded.user, upgraded.order);
  }

  return NextResponse.json({
    unlocked: true,
    user: upgraded.user,
    order: upgraded.order,
    isPro: true,
  });
}
