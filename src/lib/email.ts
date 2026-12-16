import type { OrderRecord, UserRecord } from "@/lib/entitlements-store";

export async function sendOtpEmail(
  email: string,
  code: string
): Promise<{ sentViaResend: boolean }> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "ATSPulse AI <no-reply@atspulse.ai>";

  if (!resendKey) {
    return { sentViaResend: false };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: `${code} is your ATSPulse AI login code`,
        html: `<p>Your 1-time verification code is <strong>${code}</strong>. It expires in 10 minutes.</p>`,
      }),
    });
    return { sentViaResend: res.ok };
  } catch {
    return { sentViaResend: false };
  }
}

export async function sendPaymentReceiptEmail(
  user: UserRecord,
  order: OrderRecord
): Promise<{ sentViaResend: boolean }> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "ATSPulse AI <receipts@atspulse.ai>";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!resendKey) {
    return { sentViaResend: false };
  }

  const amountDisplay =
    order.currency === "INR" ? `₹${order.amount}` : `$${order.amount}`;
  const planName =
    order.tierId === "pass-7d" ? "7-Day Job Hunt Pass" : "Pro Monthly";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [user.email],
        subject: `Receipt ${order.receiptId} — ${planName} Unlocked`,
        html: `
          <h2>Thank you for upgrading to ${planName}</h2>
          <p>Receipt ID: <strong>${order.receiptId}</strong></p>
          <p>Amount Paid: <strong>${amountDisplay} (${order.currency})</strong></p>
          <p>Access Valid Until: <strong>${user.passExpiresAt ? new Date(user.passExpiresAt).toDateString() : "Active"}</strong></p>
          <p><a href="${appUrl}/#analyzer">Return to ATSPulse AI to export your tailored PDF &amp; DOCX</a></p>
        `,
      }),
    });
    return { sentViaResend: res.ok };
  } catch {
    return { sentViaResend: false };
  }
}
