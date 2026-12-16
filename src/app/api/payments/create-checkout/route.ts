import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import { createOrderRecord } from "@/lib/entitlements-store";

const TIER_AMOUNTS: Record<
  "pass-7d" | "pro-monthly",
  { INR: number; USD: number; label: string }
> = {
  "pass-7d": {
    INR: 149,
    USD: 9,
    label: "ATSPulse 7-Day Job Hunt Pass",
  },
  "pro-monthly": {
    INR: 299,
    USD: 19,
    label: "ATSPulse Pro Monthly",
  },
};

export async function POST(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in first to continue to checkout." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    tierId?: unknown;
    currency?: unknown;
  } | null;

  const tierId =
    body?.tierId === "pass-7d" || body?.tierId === "pro-monthly"
      ? body.tierId
      : null;
  const currency =
    body?.currency === "INR" || body?.currency === "USD" ? body.currency : null;

  if (!tierId || !currency) {
    return NextResponse.json(
      { error: "Valid tierId and currency (INR or USD) are required." },
      { status: 400 }
    );
  }

  const pricing = TIER_AMOUNTS[tierId];
  const amount = pricing[currency];
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // 1. India INR -> Razorpay Order API (if configured)
  const rzpKeyId = process.env.RAZORPAY_KEY_ID;
  const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET;

  if (currency === "INR" && rzpKeyId && rzpKeySecret) {
    try {
      const authHeader = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString(
        "base64"
      );
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amount * 100,
          currency: "INR",
          receipt: `atsp_${Date.now()}`,
          notes: {
            userId: user.id,
            tierId,
            email: user.email,
          },
        }),
      });

      const rzpOrder = (await rzpRes.json()) as {
        id?: string;
        error?: { description?: string };
      };
      if (!rzpRes.ok || !rzpOrder.id) {
        return NextResponse.json(
          {
            error:
              rzpOrder.error?.description ||
              "Unable to create Razorpay order.",
          },
          { status: 502 }
        );
      }

      const order = await createOrderRecord({
        userId: user.id,
        email: user.email,
        tierId,
        currency: "INR",
        amount,
        provider: "razorpay",
        providerOrderId: rzpOrder.id,
      });

      return NextResponse.json({
        provider: "razorpay",
        keyId: rzpKeyId,
        orderId: order.id,
        providerOrderId: rzpOrder.id,
        amountPaise: amount * 100,
        currency: "INR",
        displayAmount: `₹${amount}`,
        description: pricing.label,
        prefill: {
          name: user.name,
          email: user.email,
        },
      });
    } catch {
      return NextResponse.json(
        { error: "Razorpay gateway unreachable. Please try again." },
        { status: 502 }
      );
    }
  }

  // 2. Global USD -> Stripe Checkout Session API (if configured)
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (currency === "USD" && stripeKey) {
    try {
      const params = new URLSearchParams({
        mode: tierId === "pro-monthly" ? "subscription" : "payment",
        customer_email: user.email,
        success_url: `${appUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}#analyzer`,
        cancel_url: `${appUrl}/#pricing`,
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][product_data][name]": pricing.label,
        "line_items[0][price_data][unit_amount]": String(amount * 100),
        "line_items[0][quantity]": "1",
        "metadata[userId]": user.id,
        "metadata[tierId]": tierId,
      });

      if (tierId === "pro-monthly") {
        params.set("line_items[0][price_data][recurring][interval]", "month");
      }

      const stripeRes = await fetch(
        "https://api.stripe.com/v1/checkout/sessions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );

      const session = (await stripeRes.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };

      if (!stripeRes.ok || !session.id || !session.url) {
        return NextResponse.json(
          {
            error:
              session.error?.message ||
              "Unable to create Stripe checkout session.",
          },
          { status: 502 }
        );
      }

      const order = await createOrderRecord({
        userId: user.id,
        email: user.email,
        tierId,
        currency: "USD",
        amount,
        provider: "stripe",
        providerOrderId: session.id,
      });

      return NextResponse.json({
        provider: "stripe",
        orderId: order.id,
        checkoutUrl: session.url,
        displayAmount: `$${amount}`,
        description: pricing.label,
      });
    } catch {
      return NextResponse.json(
        { error: "Stripe gateway unreachable. Please try again." },
        { status: 502 }
      );
    }
  }

  // 3. Sandbox Self-Serve Checkout (local dev only — blocked on live Vercel production)
  if (process.env.VERCEL === "1") {
    return NextResponse.json(
      {
        error:
          currency === "USD"
            ? "Global USD checkout is launching soon. Switch currency to INR (₹) to pay instantly via Razorpay."
            : "Payment gateway is temporarily unavailable. Please try again shortly.",
      },
      { status: 503 }
    );
  }

  const sandboxOrderId = `order_sbx_${crypto.randomUUID().slice(0, 10)}`;
  const order = await createOrderRecord({
    userId: user.id,
    email: user.email,
    tierId,
    currency,
    amount,
    provider: "sandbox",
    providerOrderId: sandboxOrderId,
  });

  return NextResponse.json({
    provider: "sandbox",
    orderId: order.id,
    providerOrderId: sandboxOrderId,
    currency,
    amount,
    displayAmount: currency === "INR" ? `₹${amount}` : `$${amount}`,
    description: pricing.label,
    supportedMethods:
      currency === "INR"
        ? ["UPI (GPay / PhonePe / Paytm)", "Indian Debit / Credit Card"]
        : ["International Card", "Apple Pay / Google Pay"],
  });
}
