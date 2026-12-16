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

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return NextResponse.json(
      { error: "Stripe is not configured." },
      { status: 500 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    sessionId?: string;
  } | null;

  const sessionId = body?.sessionId?.trim() || "";
  if (!sessionId) {
    return NextResponse.json(
      { error: "Stripe sessionId is required." },
      { status: 400 }
    );
  }

  const existingOrder = await getOrderByProviderOrderId(sessionId);
  if (!existingOrder || existingOrder.userId !== user.id) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const stripeRes = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: { Authorization: `Bearer ${stripeKey}` },
    }
  );
  const session = (await stripeRes.json()) as {
    payment_status?: string;
    payment_intent?: string;
  };

  if (!stripeRes.ok || session.payment_status !== "paid") {
    return NextResponse.json(
      { error: "Payment not completed yet." },
      { status: 402 }
    );
  }

  const upgraded = await markOrderPaidAndUpgrade(
    existingOrder.id,
    session.payment_intent || sessionId
  );
  if (!upgraded) {
    return NextResponse.json(
      { error: "Unable to upgrade user pass." },
      { status: 500 }
    );
  }

  if (!upgraded.alreadyPaid) {
    await sendPaymentReceiptEmail(upgraded.user, upgraded.order);
  }

  return NextResponse.json({
    unlocked: true,
    isPro: true,
    user: upgraded.user,
    order: upgraded.order,
  });
}
