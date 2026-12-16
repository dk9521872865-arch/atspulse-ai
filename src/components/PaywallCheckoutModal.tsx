"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { PRICING_TIERS, type Currency, type PricingTier } from "@/lib/ats-data";
import type { OrderRecord, UserRecord } from "@/lib/entitlements-store";

interface PaywallCheckoutModalProps {
  currency: Currency;
  selectedTier: PricingTier;
  user: UserRecord | null;
  allowGoogleSignIn: boolean;
  onSelectTierChange: (tier: PricingTier) => void;
  onAuthSuccess: (user: UserRecord, isPro: boolean) => void;
  onPaymentSuccess: (user: UserRecord, order: OrderRecord) => void;
  onClose: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

interface CreateCheckoutResponse {
  provider: "razorpay" | "stripe" | "sandbox";
  keyId?: string;
  orderId: string;
  providerOrderId?: string;
  amountPaise?: number;
  currency?: string;
  displayAmount: string;
  description: string;
  checkoutUrl?: string;
  prefill?: { name: string; email: string };
  supportedMethods?: string[];
  error?: string;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PaywallCheckoutModal({
  currency,
  selectedTier,
  user,
  allowGoogleSignIn,
  onSelectTierChange,
  onAuthSuccess,
  onPaymentSuccess,
  onClose,
}: PaywallCheckoutModalProps) {
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [sandboxOrder, setSandboxOrder] =
    useState<CreateCheckoutResponse | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<OrderRecord | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const paidTiers = PRICING_TIERS.filter((t) => t.id !== "free");
  const priceText =
    currency === "INR"
      ? `₹${selectedTier.priceInr}`
      : `$${selectedTier.priceUsd}`;

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        sent?: boolean;
        devOtpHint?: string;
        error?: string;
      };
      if (!res.ok || !data.sent) {
        setErrorMsg(data.error || "Failed to send OTP.");
        return;
      }
      setOtpSent(true);
      setDevOtpHint(data.devOtpHint || null);
    } catch {
      setErrorMsg("Network error sending OTP.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otpCode }),
      });
      const data = (await res.json()) as {
        user?: UserRecord;
        isPro?: boolean;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || "Invalid OTP code.");
        return;
      }
      onAuthSuccess(data.user, Boolean(data.isPro));
    } catch {
      setErrorMsg("Network error verifying OTP.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/google?mode=sandbox");
      if (res.redirected) {
        window.location.href = res.url;
        return;
      }
      const data = (await res.json()) as {
        user?: UserRecord;
        isPro?: boolean;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || "Google sign-in unavailable.");
        return;
      }
      onAuthSuccess(data.user, Boolean(data.isPro));
    } catch {
      setErrorMsg("Unable to start Google sign-in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleStartCheckout() {
    setErrorMsg(null);
    setCheckoutLoading(true);

    try {
      const res = await fetch("/api/payments/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierId: selectedTier.id,
          currency,
        }),
      });
      const data = (await res.json()) as CreateCheckoutResponse;

      if (!res.ok) {
        setErrorMsg(data.error || "Unable to initialize checkout.");
        return;
      }

      if (data.provider === "stripe" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.provider === "razorpay" && data.keyId && data.providerOrderId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setErrorMsg("Unable to load Razorpay checkout script.");
          return;
        }
        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amountPaise,
          currency: data.currency,
          name: "ATSPulse AI",
          description: data.description,
          order_id: data.providerOrderId,
          prefill: data.prefill,
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = (await verifyRes.json()) as {
              unlocked?: boolean;
              user?: UserRecord;
              order?: OrderRecord;
              error?: string;
            };
            if (verifyRes.ok && verifyData.user && verifyData.order) {
              setCompletedReceipt(verifyData.order);
              onPaymentSuccess(verifyData.user, verifyData.order);
            } else {
              setErrorMsg(
                verifyData.error || "Payment signature verification failed."
              );
            }
          },
        });
        rzp.open();
        return;
      }

      if (data.provider === "sandbox") {
        setSandboxOrder(data);
      }
    } catch {
      setErrorMsg("Network error starting checkout.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleConfirmSandbox() {
    if (!sandboxOrder?.providerOrderId) return;
    setErrorMsg(null);
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/payments/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerOrderId: sandboxOrder.providerOrderId,
        }),
      });
      const data = (await res.json()) as {
        unlocked?: boolean;
        user?: UserRecord;
        order?: OrderRecord;
        error?: string;
      };
      if (!res.ok || !data.user || !data.order) {
        setErrorMsg(data.error || "Sandbox confirmation failed.");
        return;
      }
      setCompletedReceipt(data.order);
      onPaymentSuccess(data.user, data.order);
    } catch {
      setErrorMsg("Network error confirming payment.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        {completedReceipt ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3
              id="checkout-modal-title"
              className="text-xl font-extrabold text-slate-900"
            >
              Pass Unlocked!
            </h3>
            <p className="text-xs text-slate-600">
              All AI-tailored bullets, full cover letter, and ATS PDF/DOCX
              exports are now unlocked.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-xs text-slate-700">
              <p>
                <strong>Receipt ID:</strong> {completedReceipt.receiptId}
              </p>
              <p>
                <strong>Amount Paid:</strong>{" "}
                {completedReceipt.currency === "INR"
                  ? `₹${completedReceipt.amount}`
                  : `$${completedReceipt.amount}`}
              </p>
              <p>
                <strong>Email:</strong> {completedReceipt.email}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Continue to Download PDF / DOCX
            </button>
          </div>
        ) : !user ? (
          /* Stage 1: Seamless Sign-In */
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              <Lock className="h-3.5 w-3.5" />
              Step 1 of 2 • Quick Sign-In
            </div>

            <div>
              <h3
                id="checkout-modal-title"
                className="text-xl font-extrabold text-slate-900"
              >
                Save &amp; Unlock Your ATS Pass
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Sign in so your {selectedTier.name} ({priceText}) and receipt
                stay tied to your account.
              </p>
            </div>

            {allowGoogleSignIn && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  Continue with Google (1-Click)
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 text-[11px] font-medium text-slate-400">
                    or sign in with Email OTP
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
              </>
            )}

            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-2.5">
                <div className="relative">
                  <Mail className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-blue-500 focus:outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {authLoading ? "Sending code..." : "Send 6-Digit Email Code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-2.5">
                {devOtpHint ? (
                  <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                    <strong>Verification Code:</strong>{" "}
                    <span className="font-mono font-bold">{devOtpHint}</span>
                  </p>
                ) : (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    6-digit code sent to <strong>{email}</strong>. Check your
                    inbox or spam folder.
                  </p>
                )}
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center font-mono text-sm tracking-widest text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode("");
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                  >
                    Change Email
                  </button>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {authLoading ? "Verifying..." : "Verify & Continue"}
                  </button>
                </div>
              </form>
            )}

            {errorMsg && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {errorMsg}
              </p>
            )}
          </div>
        ) : sandboxOrder ? (
          /* Stage 2b: Sandbox Self-Serve Payment Confirmation */
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              <CreditCard className="h-3.5 w-3.5" />
              Self-Serve Sandbox Checkout
            </div>
            <h3
              id="checkout-modal-title"
              className="text-xl font-extrabold text-slate-900"
            >
              {sandboxOrder.description} — {sandboxOrder.displayAmount}
            </h3>
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Live {currency === "INR" ? "Razorpay" : "Stripe"} keys are not set
              in <code>.env.local</code>, so this local sandbox verifies the
              exact entitlement &amp; receipt unlock flow.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <p>
                <strong>Account:</strong> {user.email}
              </p>
              <p>
                <strong>Order Ref:</strong>{" "}
                <span className="font-mono">{sandboxOrder.providerOrderId}</span>
              </p>
              <p>
                <strong>Methods:</strong>{" "}
                {sandboxOrder.supportedMethods?.join(" • ")}
              </p>
            </div>
            {errorMsg && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </p>
            )}
            <button
              type="button"
              onClick={handleConfirmSandbox}
              disabled={checkoutLoading}
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {checkoutLoading
                ? "Confirming..."
                : `Confirm ${sandboxOrder.displayAmount} Payment & Unlock`}
            </button>
          </div>
        ) : (
          /* Stage 2a: Dual Plan & Payment Launcher */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pr-8 text-xs">
              <span className="font-bold uppercase tracking-wider text-blue-600">
                Step 2 of 2 • Self-Serve Checkout
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                {user.email}
              </span>
            </div>

            <h3
              id="checkout-modal-title"
              className="text-xl font-extrabold text-slate-900"
            >
              Choose Your Pass ({currency})
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {paidTiers.map((tier) => {
                const active = tier.id === selectedTier.id;
                const tierPrice =
                  currency === "INR"
                    ? `₹${tier.priceInr}`
                    : `$${tier.priceUsd}`;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onSelectTierChange(tier)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-blue-600 bg-blue-50/70"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="block text-xs font-bold text-slate-900">
                      {tier.name}
                    </span>
                    <span className="mt-1 block text-lg font-extrabold text-blue-700">
                      {tierPrice}
                    </span>
                  </button>
                );
              })}
            </div>

            <ul className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-700">
              {selectedTier.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            {errorMsg && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={handleStartCheckout}
              disabled={checkoutLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <CreditCard className="h-4 w-4 text-amber-400" />
              {checkoutLoading
                ? "Initializing checkout..."
                : currency === "INR"
                  ? `Pay ${priceText} via UPI / Cards`
                  : `Pay ${priceText} via Card / Apple Pay`}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Instant unlock • Receipt email •{" "}
              <Link href="/terms" className="underline hover:text-slate-800">
                Terms
              </Link>{" "}
              &amp;{" "}
              <Link href="/privacy" className="underline hover:text-slate-800">
                Privacy
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
