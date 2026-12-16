import type { Metadata } from "next";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — ATSPulse AI",
  description:
    "Self-serve subscription cancellation and refund eligibility terms for ATSPulse AI (India & Global).",
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link
              href="/contact"
              className="text-slate-600 hover:text-slate-900"
            >
              Contact
            </Link>
            <Link
              href="/#analyzer"
              className="rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Free ATS Check →
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <article className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Billing &amp; Refunds
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Last Updated: December 16, 2026 • ATSPulse.ai
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="text-base font-bold text-slate-900">
                1. Free Check Before Payment
              </h2>
              <p className="mt-2">
                Every user can upload or paste a resume and view their free ATS
                Score, keyword gaps, and preview bullets before choosing a paid
                pass.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                2. Self-Serve Subscription Cancellation
              </h2>
              <p className="mt-2">
                The <strong>7-Day Job Hunt Pass</strong> (₹149 / $9) is a
                one-time purchase with no auto-renewal. For{" "}
                <strong>Pro Monthly</strong> (₹299 / $19), you can cancel
                anytime in 1 click from{" "}
                <Link
                  href="/dashboard"
                  className="font-semibold text-blue-600 underline"
                >
                  My Dashboard
                </Link>
                —your access continues until the end of the active billing
                cycle.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                3. Refund Eligibility &amp; Timeline
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Duplicate or Failed Unlock:</strong> If you were
                  charged twice or experienced a technical issue preventing PDF
                  or DOCX export, email{" "}
                  <a
                    href="mailto:admin@atspulse.com"
                    className="font-semibold text-blue-600 underline"
                  >
                    admin@atspulse.com
                  </a>{" "}
                  within <strong>7 days</strong> with your Receipt ID (
                  <code>RCP-...</code>).
                </li>
                <li>
                  <strong>Processing Time:</strong> Approved refunds are issued
                  back to your original payment method (UPI / Card via Razorpay
                  or Stripe) within <strong>5–7 business days</strong>.
                </li>
              </ul>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
