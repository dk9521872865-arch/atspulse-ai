import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Privacy Policy — ATSPulse AI",
  description:
    "How ATSPulse AI handles your uploaded resumes, job descriptions, email OTP sessions, 24-hour guest auto-delete, and payment receipts.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/terms" className="text-slate-600 hover:text-slate-900">
              Terms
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
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Privacy-First Resume Handling
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Effective Date: December 16, 2026 • Applies to ATSPulse.ai (India
            &amp; Global)
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="text-base font-bold text-slate-900">
                1. Information We Process
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Resume &amp; Job Description Content:</strong> Text
                  extracted from PDF, DOCX, or TXT files you upload or paste
                  solely to compute ATS scores, keyword diagnostics, tailored
                  bullets, and PDF/DOCX exports.
                </li>
                <li>
                  <strong>Account &amp; Billing Details:</strong> Your email
                  address and name when you sign in via Email OTP or Google
                  OAuth, plus payment order IDs and receipt records. We never
                  store raw card numbers or UPI PINs.
                </li>
                <li>
                  <strong>Aggregated Funnel Metrics:</strong> Anonymous event
                  counts (e.g., scans completed, exports) with zero personal
                  contact information attached.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                2. Zero Selling &amp; 24-Hour Guest Auto-Delete
              </h2>
              <p className="mt-2">
                We <strong>never sell, rent, or share</strong> your resume or
                contact details with third-party recruiters, job boards, or data
                brokers. Temporary guest scan metadata automatically expires
                after <strong>24 hours</strong> and is purged via scheduled
                cleanup.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                3. Your Data Rights &amp; 1-Click Permanent Deletion
              </h2>
              <p className="mt-2">
                Signed-in users can permanently wipe all saved resume versions,
                order records, and account information at any time using the{" "}
                <strong>Delete My Data</strong> button inside{" "}
                <Link
                  href="/dashboard#privacy"
                  className="font-semibold text-blue-600 underline"
                >
                  My Dashboard
                </Link>
                .
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                4. Third-Party Infrastructure &amp; Payment Processors
              </h2>
              <p className="mt-2">
                Depending on your region and actions, data is processed securely
                via HTTPS by trusted providers: <strong>Razorpay</strong> (India
                INR UPI/Card checkout), <strong>Stripe</strong> (Global USD
                checkout), <strong>Resend</strong> (OTP &amp; receipt emails),
                and <strong>Vercel / PostgreSQL</strong> hosting.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                5. Cookies &amp; Contact
              </h2>
              <p className="mt-2">
                We use strictly necessary HTTP-only session cookies to keep you
                signed in and remember your active Pass. For privacy questions
                or deletion requests, contact{" "}
                <a
                  href="mailto:admin@atspulse.com"
                  className="font-semibold text-blue-600 underline"
                >
                  admin@atspulse.com
                </a>
                .
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
