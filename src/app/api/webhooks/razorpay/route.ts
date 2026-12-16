import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendPaymentReceiptEmail } from "@/lib/email";
import {
  getOrderByProviderOrderId,
  markOrderPaidAndUpgrade,
} from "@/lib/entitlements-store";

export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Razorpay webhook secret not configured." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string } };
      order?: { entity?: { id?: string } };
    };
  };

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const providerOrderId =
      event.payload?.payment?.entity?.order_id ||
      event.payload?.order?.entity?.id ||
      "";
    const paymentId = event.payload?.payment?.entity?.id || "rzp_webhook";

    if (providerOrderId) {
      const order = await getOrderByProviderOrderId(providerOrderId);
      if (order) {
        const upgraded = await markOrderPaidAndUpgrade(order.id, paymentId);
        if (upgraded && !upgraded.alreadyPaid) {
          await sendPaymentReceiptEmail(upgraded.user, upgraded.order);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
