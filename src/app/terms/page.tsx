import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Terms & Conditions — ATSPulse AI",
  description:
    "Terms of Service, billing, subscription cancellation, refund policy, and truthful resume usage rules for ATSPulse AI.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link
              href="/privacy"
              className="text-slate-600 hover:text-slate-900"
            >
              Privacy Policy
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
            <FileText className="h-3.5 w-3.5" />
            Terms of Service
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Last Updated: December 16, 2026 • ATSPulse.ai
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="text-base font-bold text-slate-900">
                1. Acceptance &amp; Service Scope
              </h2>
              <p className="mt-2">
                By accessing or using ATSPulse.ai, you agree to these Terms.
                ATSPulse provides self-serve Applicant Tracking System (ATS)
                resume diagnostics, truthful bullet optimization, cover letter
                drafting, and clean PDF/DOCX export tools.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                2. Accuracy &amp; User Responsibility
              </h2>
              <p className="mt-2">
                Our tailoring engine inserts bracketed placeholders such as{" "}
                <code>[X%]</code> or <code>[N+]</code> when measurable numbers
                are missing from your original resume. You are solely
                responsible for reviewing, editing, and confirming that every
                metric, skill, title, and date in your exported resume is
                accurate and truthful before submitting job applications.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                3. Pricing, Billing &amp; Self-Serve Cancellation
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>7-Day Job Hunt Pass (₹149 INR / $9 USD):</strong>{" "}
                  One-time payment with automatic expiry after 7 days; no
                  recurring charges.
                </li>
                <li>
                  <strong>Pro Monthly (₹299 INR / $19 USD):</strong> Monthly
                  plan that you can cancel anytime in 1 click from{" "}
                  <Link
                    href="/dashboard"
                    className="font-semibold text-blue-600 underline"
                  >
                    My Dashboard
                  </Link>{" "}
                  with zero calling or support tickets. Access remains active
                  through the end of your current paid period.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                4. Refund Policy
              </h2>
              <p className="mt-2">
                Because ATSPulse provides instant digital software access and
                resume exports, completed passes are generally non-refundable
                once exports are downloaded. However, if you experience a
                duplicate charge or technical failure preventing export, write
                to{" "}
                <a
                  href="mailto:admin@atspulse.com"
                  className="font-semibold text-blue-600 underline"
                >
                  admin@atspulse.com
                </a>{" "}
                within 7 days with your Receipt ID (`RCP-...`) for a full
                review and refund.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                5. Acceptable Use &amp; Disclaimer
              </h2>
              <p className="mt-2">
                Automated scraping, API abuse, or bypassing rate limits is
                prohibited. ATSPulse improves resume structure and keyword
                alignment, but does not guarantee job interviews or employment
                offers.
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
