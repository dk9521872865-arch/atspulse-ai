"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Navbar } from "@/components/Navbar";
import { HeroAnalyzer } from "@/components/HeroAnalyzer";
import { BeforeAfterShowcase } from "@/components/BeforeAfterShowcase";
import { HowItWorks } from "@/components/HowItWorks";
import { PricingSection } from "@/components/PricingSection";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { PaywallCheckoutModal } from "@/components/PaywallCheckoutModal";
import { trackFunnelEvent } from "@/lib/analytics";
import { PRICING_TIERS, type Currency, type PricingTier } from "@/lib/ats-data";
import type { UserRecord } from "@/lib/entitlements-store";

const emptySubscribe = () => () => {};

function getDetectedCurrency(): Currency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz === "Asia/Kolkata" || tz === "Asia/Calcutta" ? "INR" : "USD";
  } catch {
    return "USD";
  }
}

export function LandingPageClient() {
  const detectedCurrency = useSyncExternalStore<Currency>(
    emptySubscribe,
    getDetectedCurrency,
    () => "INR"
  );
  const [manualCurrency, setManualCurrency] = useState<Currency | null>(null);
  const currency = manualCurrency ?? detectedCurrency;

  const [user, setUser] = useState<UserRecord | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [allowGoogleSignIn, setAllowGoogleSignIn] = useState(false);
  const [selectedTier, setSelectedTier] = useState<PricingTier | null>(null);

  useEffect(() => {
    trackFunnelEvent("landing_viewed");
    let active = true;

    const params = new URLSearchParams(window.location.search);
    const stripeSessionId =
      params.get("checkout") === "success" ? params.get("session_id") : null;

    fetch("/api/auth/session")
      .then((res) => res.json())
      .then(
        async (data: {
          user?: UserRecord | null;
          isPro?: boolean;
          authCapabilities?: { googleEnabled?: boolean; isLocalSandbox?: boolean };
        }) => {
          if (!active) return;
          setUser(data.user || null);
          setIsPro(Boolean(data.isPro));
          setAllowGoogleSignIn(
            Boolean(
              data.authCapabilities?.googleEnabled ||
                data.authCapabilities?.isLocalSandbox
            )
          );

          if (stripeSessionId && data.user) {
            const verifyRes = await fetch("/api/payments/stripe/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId: stripeSessionId }),
            });
            if (active && verifyRes.ok) {
              const verified = (await verifyRes.json()) as {
                user?: UserRecord;
                isPro?: boolean;
              };
              if (verified.user) setUser(verified.user);
              if (verified.isPro) setIsPro(true);
            }
          }
        }
      )
      .catch(() => {
        // Ignore initial session fetch errors
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSelectTier(tier: PricingTier) {
    if (tier.id === "free") {
      document
        .getElementById("analyzer")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    trackFunnelEvent("paywall_clicked", { tier: tier.id, currency });
    setSelectedTier(tier);
  }

  function handleUnlockClick() {
    const passTier = PRICING_TIERS.find((t) => t.id === "pass-7d");
    if (passTier) {
      trackFunnelEvent("paywall_clicked", { tier: passTier.id, currency });
      setSelectedTier(passTier);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
    setIsPro(false);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        currency={currency}
        user={user}
        isPro={isPro}
        onCurrencyChange={setManualCurrency}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        <HeroAnalyzer
          currency={currency}
          isPro={isPro}
          isSignedIn={Boolean(user)}
          onUnlockClick={handleUnlockClick}
        />
        <BeforeAfterShowcase />
        <HowItWorks />
        <PricingSection
          currency={currency}
          onCurrencyChange={setManualCurrency}
          onSelectTier={handleSelectTier}
        />
        <FaqSection />
      </main>

      <Footer currency={currency} onCurrencyChange={setManualCurrency} />

      {selectedTier && (
        <PaywallCheckoutModal
          currency={currency}
          selectedTier={selectedTier}
          user={user}
          allowGoogleSignIn={allowGoogleSignIn}
          onSelectTierChange={setSelectedTier}
          onAuthSuccess={(authedUser, authedIsPro) => {
            setUser(authedUser);
            setIsPro(authedIsPro);
          }}
          onPaymentSuccess={(upgradedUser, order) => {
            trackFunnelEvent("payment_succeeded", {
              tier: order.tierId,
              currency: order.currency,
            });
            setUser(upgradedUser);
            setIsPro(true);
          }}
          onClose={() => setSelectedTier(null)}
        />
      )}
    </div>
  );
}
