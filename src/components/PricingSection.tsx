"use client";

import { Check, Sparkles } from "lucide-react";
import { PRICING_TIERS, type Currency, type PricingTier } from "@/lib/ats-data";

interface PricingSectionProps {
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  onSelectTier: (tier: PricingTier) => void;
}

export function PricingSection({
  currency,
  onCurrencyChange,
  onSelectTier,
}: PricingSectionProps) {
  return (
    <section id="pricing" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Simple, Transparent Pricing
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Pay Only When You&apos;re Ready to Tailor &amp; Export
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Check your ATS score free first. Upgrade in 1 click via UPI/Cards
            (India) or international cards (Global).
          </p>

          <div className="mt-6 inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => onCurrencyChange("INR")}
              className={`rounded-lg px-4 py-2 transition ${
                currency === "INR"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              India Pricing (INR ₹)
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange("USD")}
              className={`rounded-lg px-4 py-2 transition ${
                currency === "USD"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Global Pricing (USD $)
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((tier) => {
            const price =
              currency === "INR"
                ? `₹${tier.priceInr}`
                : `$${tier.priceUsd}`;
            const billingNote =
              currency === "INR" ? tier.billingNoteInr : tier.billingNoteUsd;

            return (
              <div
                key={tier.id}
                className={`relative flex flex-col rounded-2xl border p-6 sm:p-7 ${
                  tier.highlighted
                    ? "border-blue-600 bg-slate-900 text-white shadow-xl shadow-blue-900/15"
                    : "border-slate-200 bg-white text-slate-900 shadow-xs"
                }`}
              >
                {tier.badge && (
                  <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
                    <Sparkles className="h-3 w-3" />
                    {tier.badge}
                  </span>
                )}

                <div>
                  <h3 className="text-lg font-bold">{tier.name}</h3>
                  <p
                    className={`mt-1 text-xs ${
                      tier.highlighted ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {tier.tagline}
                  </p>
                </div>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight">
                    {price}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      tier.highlighted ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {billingNote}
                  </span>
                </div>

                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          tier.highlighted
                            ? "text-emerald-400"
                            : "text-blue-600"
                        }`}
                      />
                      <span
                        className={
                          tier.highlighted ? "text-slate-200" : "text-slate-700"
                        }
                      >
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onSelectTier(tier)}
                  className={`mt-8 w-full rounded-xl px-4 py-3 text-sm font-bold transition ${
                    tier.highlighted
                      ? "bg-blue-600 text-white hover:bg-blue-500"
                      : "border border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {tier.ctaLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
