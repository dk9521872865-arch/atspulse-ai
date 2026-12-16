import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendPaymentReceiptEmail } from "@/lib/email";
import {
  getOrderByProviderOrderId,
  markOrderPaidAndUpgrade,
} from "@/lib/entitlements-store";

function verifyStripeSignature(
  rawBody: string,
  header: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );

  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const sigBuf = Buffer.from(v1);
  const expBuf = Buffer.from(expected);
  return (
    sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)
  );
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secret not configured." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const sigHeader = request.headers.get("stripe-signature") || "";

  if (!verifyStripeSignature(rawBody, sigHeader, webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_intent?: string;
      };
    };
  };

  if (event.type === "checkout.session.completed") {
    const sessionId = event.data?.object?.id || "";
    const paymentIntent =
      event.data?.object?.payment_intent || "stripe_webhook";

    if (sessionId) {
      const order = await getOrderByProviderOrderId(sessionId);
      if (order) {
        const upgraded = await markOrderPaidAndUpgrade(order.id, paymentIntent);
        if (upgraded && !upgraded.alreadyPaid) {
          await sendPaymentReceiptEmail(upgraded.user, upgraded.order);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
