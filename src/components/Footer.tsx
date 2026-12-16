import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import type { Currency } from "@/lib/ats-data";

interface FooterProps {
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
}

export function Footer({ currency, onCurrencyChange }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <div>
          <div className="flex items-center justify-center sm:justify-start">
            <BrandLogo size="sm" />
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-500 sm:justify-start">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Encrypted resume checks • Auto-delete • Built by{" "}
            <strong className="font-semibold text-slate-700">Dharmendra</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-slate-500">
          <Link href="/ats-score-checker" className="hover:text-slate-900">
            ATS Score Checker
          </Link>
          <Link href="/resume-tailor" className="hover:text-slate-900">
            Resume Tailor
          </Link>
          <Link href="/cover-letter-generator" className="hover:text-slate-900">
            Cover Letter
          </Link>
          <Link
            href="/resume-keywords/software-engineer"
            className="hover:text-slate-900"
          >
            Role Keywords
          </Link>
          <Link href="/dashboard" className="hover:text-slate-900">
            Dashboard
          </Link>
          <Link href="/privacy" className="hover:text-slate-900">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-slate-900">
            Terms
          </Link>
          <Link href="/refund-policy" className="hover:text-slate-900">
            Refunds
          </Link>
          <Link href="/contact" className="hover:text-slate-900">
            Contact
          </Link>
          <button
            type="button"
            onClick={() =>
              onCurrencyChange(currency === "INR" ? "USD" : "INR")
            }
            className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-slate-50"
          >
            Currency: {currency === "INR" ? "INR (₹)" : "USD ($)"}
          </button>
        </div>
      </div>
    </footer>
  );
}
