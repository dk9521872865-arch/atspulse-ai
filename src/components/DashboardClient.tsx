"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Lock,
  Receipt,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PaywallCheckoutModal } from "@/components/PaywallCheckoutModal";
import { PRICING_TIERS, type Currency, type PricingTier } from "@/lib/ats-data";
import type {
  OrderRecord,
  SavedResumeVersion,
  UserRecord,
} from "@/lib/entitlements-store";

const emptySubscribe = () => () => {};

function getDetectedCurrency(): Currency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz === "Asia/Kolkata" || tz === "Asia/Calcutta" ? "INR" : "USD";
  } catch {
    return "USD";
  }
}

export function DashboardClient() {
  const detectedCurrency = useSyncExternalStore<Currency>(
    emptySubscribe,
    getDetectedCurrency,
    () => "INR"
  );
  const [manualCurrency, setManualCurrency] = useState<Currency | null>(null);
  const currency = manualCurrency ?? detectedCurrency;

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [allowGoogleSignIn, setAllowGoogleSignIn] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [resumes, setResumes] = useState<SavedResumeVersion[]>([]);
  const [selectedTier, setSelectedTier] = useState<PricingTier | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingData, setDeletingData] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      const sessionRes = await fetch("/api/auth/session");
      const sessionData = (await sessionRes.json()) as {
        user?: UserRecord | null;
        isPro?: boolean;
        orders?: OrderRecord[];
        authCapabilities?: { googleEnabled?: boolean; isLocalSandbox?: boolean };
      };

      setUser(sessionData.user || null);
      setIsPro(Boolean(sessionData.isPro));
      setAllowGoogleSignIn(
        Boolean(
          sessionData.authCapabilities?.googleEnabled ||
            sessionData.authCapabilities?.isLocalSandbox
        )
      );
      setOrders(sessionData.orders || []);

      if (sessionData.user) {
        const resRes = await fetch("/api/resumes");
        if (resRes.ok) {
          const resData = (await resRes.json()) as {
            resumes?: SavedResumeVersion[];
          };
          setResumes(resData.resumes || []);
        }
      } else {
        setResumes([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then(
        async (sessionData: {
          user?: UserRecord | null;
          isPro?: boolean;
          orders?: OrderRecord[];
          authCapabilities?: { googleEnabled?: boolean; isLocalSandbox?: boolean };
        }) => {
          if (!active) return;
          setUser(sessionData.user || null);
          setIsPro(Boolean(sessionData.isPro));
          setAllowGoogleSignIn(
            Boolean(
              sessionData.authCapabilities?.googleEnabled ||
                sessionData.authCapabilities?.isLocalSandbox
            )
          );
          setOrders(sessionData.orders || []);

          if (sessionData.user) {
            const resRes = await fetch("/api/resumes");
            if (active && resRes.ok) {
              const resData = (await resRes.json()) as {
                resumes?: SavedResumeVersion[];
              };
              if (active) setResumes(resData.resumes || []);
            }
          } else {
            setResumes([]);
          }
        }
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
    setIsPro(false);
    setOrders([]);
    setResumes([]);
  }

  async function handleCancelSubscription() {
    setCancelling(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/billing/cancel", { method: "POST" });
      const data = (await res.json()) as {
        cancelled?: boolean;
        user?: UserRecord;
        error?: string;
      };
      if (res.ok && data.user) {
        setUser(data.user);
        setStatusMsg(
          "Subscription cancelled. Your Pro access remains active until the end of your current period."
        );
      } else {
        setStatusMsg(data.error || "Unable to cancel subscription.");
      }
    } finally {
      setCancelling(false);
    }
  }

  async function handleDeleteResume(id: string) {
    const res = await fetch(`/api/resumes?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setResumes((prev) => prev.filter((r) => r.id !== id));
    }
  }

  async function handleDownloadSaved(
    version: SavedResumeVersion,
    format: "pdf" | "docx"
  ) {
    if (!isPro) {
      const passTier = PRICING_TIERS.find((t) => t.id === "pass-7d");
      if (passTier) setSelectedTier(passTier);
      return;
    }

    const res = await fetch("/api/export-resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document: version.document, format }),
    });

    if (!res.ok) return;
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/);
    const fileName = match?.[1] || `ATS_Resume.${format}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteAllMyData() {
    setDeletingData(true);
    try {
      const res = await fetch("/api/privacy/delete-data", {
        method: "DELETE",
      });
      if (res.ok) {
        setUser(null);
        setIsPro(false);
        setOrders([]);
        setResumes([]);
        setConfirmDelete(false);
        setStatusMsg(
          "All your saved resumes, receipts, and account data have been permanently deleted."
        );
      }
    } finally {
      setDeletingData(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar
        currency={currency}
        user={user}
        isPro={isPro}
        onCurrencyChange={setManualCurrency}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              My ATS Dashboard &amp; Billing
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage saved resume versions, ATS scores, and self-serve billing
              with zero calling.
            </p>
          </div>
          <Link
            href="/#analyzer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
          >
            New ATS Scan
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {statusMsg && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {statusMsg}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading your dashboard...
          </div>
        ) : !user ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900">
              Sign in to view your saved resumes &amp; receipts
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Use Google 1-Click or Email OTP to access your job history and
              passes.
            </p>
            <button
              type="button"
              onClick={() => {
                const passTier = PRICING_TIERS.find((t) => t.id === "pass-7d");
                if (passTier) setSelectedTier(passTier);
              }}
              className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              Sign In / Unlock Pass
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Plan & Self-Serve Billing Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-amber-500" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Current Plan &amp; Billing
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    {user.plan === "pass-7d"
                      ? "7-Day Job Hunt Pass"
                      : user.plan === "pro-monthly"
                        ? "Pro Monthly Subscription"
                        : "Free Check Plan"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Signed in as <strong>{user.email}</strong>
                    {user.passExpiresAt && (
                      <>
                        {" "}
                        •{" "}
                        {user.subscriptionCancelled
                          ? "Cancelled (active until "
                          : "Valid until "}
                        <strong>
                          {new Date(user.passExpiresAt).toLocaleDateString()}
                        </strong>
                        {user.subscriptionCancelled ? ")" : ""}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {user.plan === "pro-monthly" && !user.subscriptionCancelled && (
                    <button
                      type="button"
                      onClick={handleCancelSubscription}
                      disabled={cancelling}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      {cancelling ? "Cancelling..." : "Cancel Subscription"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const tier =
                        PRICING_TIERS.find((t) => t.id === "pro-monthly") ||
                        PRICING_TIERS[1];
                      setSelectedTier(tier);
                    }}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                  >
                    {isPro ? "Renew / Switch Plan" : "Upgrade Pass"}
                  </button>
                </div>
              </div>
            </section>

            {/* Saved Resume Versions */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">
                  Saved Tailored Resumes ({resumes.length})
                </h2>
              </div>

              {resumes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                  No saved resumes yet. Scan a resume, open{" "}
                  <strong>Template Studio</strong>, and click{" "}
                  <strong>Save Version</strong>.
                </div>
              ) : (
                <div className="space-y-3">
                  {resumes.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Role: {item.targetRole} • Template:{" "}
                          {item.document.template} • Saved{" "}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">
                          Score: {item.atsScore}
                          {item.projectedScore
                            ? ` → ${item.projectedScore}`
                            : ""}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDownloadSaved(item, "pdf")}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSaved(item, "docx")}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                        >
                          <FileText className="h-3.5 w-3.5 text-blue-600" />
                          DOCX
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteResume(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Payment Receipts */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center gap-2">
                <Receipt className="h-4 w-4 text-blue-600" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Payment Receipts ({orders.length})
                </h2>
              </div>

              {orders.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No paid invoices yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-4 font-semibold">Receipt ID</th>
                        <th className="py-2 pr-4 font-semibold">Plan</th>
                        <th className="py-2 pr-4 font-semibold">Amount</th>
                        <th className="py-2 pr-4 font-semibold">Gateway</th>
                        <th className="py-2 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">
                            {ord.receiptId}
                          </td>
                          <td className="py-2.5 pr-4">
                            {ord.tierId === "pass-7d"
                              ? "7-Day Job Hunt Pass"
                              : "Pro Monthly"}
                          </td>
                          <td className="py-2.5 pr-4 font-semibold">
                            {ord.currency === "INR"
                              ? `₹${ord.amount}`
                              : `$${ord.amount}`}
                          </td>
                          <td className="py-2.5 pr-4 uppercase">
                            {ord.provider}
                          </td>
                          <td className="py-2.5">
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            {/* Privacy & Data Control (Delete My Data) */}
            <section
              id="privacy"
              className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700">
                    <ShieldAlert className="h-4 w-4" />
                    Privacy &amp; Data Control
                  </div>
                  <h2 className="mt-1 text-base font-extrabold text-slate-900">
                    Delete My Data Permanently
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Temporary guest scans auto-expire every 24 hours. Click below
                    to immediately wipe your saved resumes, billing records, and
                    account.
                  </p>
                </div>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
                  >
                    Delete My Data
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAllMyData}
                      disabled={deletingData}
                      className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    >
                      {deletingData
                        ? "Deleting..."
                        : "Confirm Permanent Delete"}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      <Footer currency={currency} onCurrencyChange={setManualCurrency} />

      {selectedTier && (
        <PaywallCheckoutModal
          currency={currency}
          selectedTier={selectedTier}
          user={user}
          allowGoogleSignIn={allowGoogleSignIn}
          onSelectTierChange={setSelectedTier}
          onAuthSuccess={() => {
            void loadDashboardData();
          }}
          onPaymentSuccess={() => {
            void loadDashboardData();
          }}
          onClose={() => setSelectedTier(null)}
        />
      )}
    </div>
  );
}
