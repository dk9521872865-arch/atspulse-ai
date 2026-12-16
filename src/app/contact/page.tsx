import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Clock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "Contact Us — ATSPulse AI",
  description:
    "Contact ATSPulse AI support for billing, receipt, refund, or data deletion inquiries.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link
              href="/refund-policy"
              className="text-slate-600 hover:text-slate-900"
            >
              Refund Policy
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
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Contact &amp; Support
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            ATSPulse.ai is a 100% self-serve SaaS platform. You can manage
            saved resumes, receipts, subscription cancellations, and data
            deletion directly from your{" "}
            <Link
              href="/dashboard"
              className="font-semibold text-blue-600 underline"
            >
              Dashboard
            </Link>
            .
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                <Mail className="h-4 w-4" />
                Support &amp; Billing Email
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">
                <a
                  href="mailto:admin@atspulse.com"
                  className="text-blue-600 underline"
                >
                  admin@atspulse.com
                </a>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Include your Receipt ID (<code>RCP-...</code>) for faster
                billing help.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Clock className="h-4 w-4" />
                Response Time
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">
                Within 24 Business Hours
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Operating Hours: Monday – Saturday, 10:00 AM – 7:00 PM IST
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Want to delete your account and resume data immediately? Visit{" "}
              <Link
                href="/dashboard#privacy"
                className="font-semibold text-blue-600 underline"
              >
                Dashboard → Privacy &amp; Data Control
              </Link>
              .
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
