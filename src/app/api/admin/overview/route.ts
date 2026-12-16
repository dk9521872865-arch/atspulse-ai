import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { isPostgresConfigured } from "@/lib/db";
import {
  getAdminOverviewData,
  isUserEntitled,
} from "@/lib/entitlements-store";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  }

  const data = await getAdminOverviewData();
  const paidOrders = data.orders.filter((o) => o.status === "paid");

  const totalRevenueInr = paidOrders
    .filter((o) => o.currency === "INR")
    .reduce((sum, o) => sum + o.amount, 0);
  const totalRevenueUsd = paidOrders
    .filter((o) => o.currency === "USD")
    .reduce((sum, o) => sum + o.amount, 0);

  const activePaidUsers = data.users.filter((u) => isUserEntitled(u)).length;

  return NextResponse.json({
    admin,
    storageMode: isPostgresConfigured() ? "postgresql" : "local-file",
    metrics: {
      totalUsers: data.users.length,
      activePaidUsers,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: data.orders.length - paidOrders.length,
      totalRevenueInr,
      totalRevenueUsd,
      totalSavedResumes: data.resumes.length,
    },
    gateways: {
      razorpayConfigured: Boolean(
        process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      ),
      razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      stripeWebhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      postgresConfigured: isPostgresConfigured(),
    },
    users: data.users,
    orders: data.orders,
    resumes: data.resumes,
  });
}
