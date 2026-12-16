"use client";

import Link from "next/link";
import { Crown, LayoutDashboard, LogOut, Sparkles, ShieldCheck } from "lucide-react";
import type { Currency } from "@/lib/ats-data";
import type { UserRecord } from "@/lib/entitlements-store";

interface NavbarProps {
  currency: Currency;
  user: UserRecord | null;
  isPro: boolean;
  onCurrencyChange: (currency: Currency) => void;
  onSignOut: () => void;
}

export function Navbar({
  currency,
  user,
  isPro,
  onCurrencyChange,
  onSignOut,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              ATSPulse<span className="text-blue-600">.ai</span>
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:inline">
              India + Global ATS Tailor
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/#analyzer" className="transition hover:text-slate-900">
            Free ATS Check
          </Link>
          <Link href="/#before-after" className="transition hover:text-slate-900">
            Before &amp; After
          </Link>
          <Link href="/#pricing" className="transition hover:text-slate-900">
            Pricing
          </Link>
          <Link href="/ats-score-checker" className="transition hover:text-slate-900">
            SEO Tools
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 transition hover:text-blue-800"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <Link
            href="/dashboard"
            aria-label="Dashboard"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 md:hidden"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-blue-600" />
            <span className="hidden xs:inline">Dash</span>
          </Link>

          <div
            role="group"
            aria-label="Currency selector"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => onCurrencyChange("INR")}
              className={`rounded-md px-2 py-1 transition sm:px-2.5 ${
                currency === "INR"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span className="hidden sm:inline">INR </span>₹
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange("USD")}
              className={`rounded-md px-2 py-1 transition sm:px-2.5 ${
                currency === "USD"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span className="hidden sm:inline">USD </span>$
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isPro ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-bold text-emerald-700 sm:px-2.5">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  <span>Pass</span>
                  <span className="hidden sm:inline">Active</span>
                </span>
              ) : (
                <span className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 sm:inline">
                  {user.email}
                </span>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <a
              href="#analyzer"
              className="hidden items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Check Score Free
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
