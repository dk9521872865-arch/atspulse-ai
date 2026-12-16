"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  Eye,
  FileText,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type { FunnelEventName } from "@/lib/analytics";
import type {
  OrderRecord,
  PlanId,
  SavedResumeVersion,
  UserRecord,
} from "@/lib/entitlements-store";

interface AdminOverviewResponse {
  admin: { email: string };
  storageMode: "postgresql" | "local-file";
  metrics: {
    totalUsers: number;
    activePaidUsers: number;
    paidOrdersCount: number;
    pendingOrdersCount: number;
    totalRevenueInr: number;
    totalRevenueUsd: number;
    totalSavedResumes: number;
  };
  gateways: {
    razorpayConfigured: boolean;
    razorpayWebhookConfigured: boolean;
    stripeConfigured: boolean;
    stripeWebhookConfigured: boolean;
    resendConfigured: boolean;
    geminiConfigured: boolean;
    postgresConfigured: boolean;
  };
  users: UserRecord[];
  orders: OrderRecord[];
  resumes: SavedResumeVersion[];
}

export function AdminDashboardClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [funnel, setFunnel] = useState<Record<FunnelEventName, number> | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<
    "orders" | "users" | "resumes" | "guide"
  >("orders");
  const [search, setSearch] = useState("");
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [inspectedResume, setInspectedResume] =
    useState<SavedResumeVersion | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, anRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/analytics"),
      ]);

      if (ovRes.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (ovRes.ok) {
        const data = (await ovRes.json()) as AdminOverviewResponse;
        setOverview(data);
      }

      if (anRes.ok) {
        const anData = (await anRes.json()) as {
          funnel?: Record<FunnelEventName, number>;
        };
        setFunnel(anData.funnel || null);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/overview"), fetch("/api/analytics")])
      .then(async ([ovRes, anRes]) => {
        if (!active) return;
        if (ovRes.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (ovRes.ok) {
          const data = (await ovRes.json()) as AdminOverviewResponse;
          if (active) setOverview(data);
        }
        if (anRes.ok) {
          const anData = (await anRes.json()) as {
            funnel?: Record<FunnelEventName, number>;
          };
          if (active) setFunnel(anData.funnel || null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  async function handleSetPlan(userId: string, plan: PlanId) {
    setStatusBanner(null);
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_plan", userId, plan }),
    });
    if (res.ok) {
      setStatusBanner(`Updated user plan to "${plan}".`);
      await loadOverview();
    }
  }

  async function handleDeleteResume(resumeId: string) {
    setStatusBanner(null);
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_resume", resumeId }),
    });
    if (res.ok) {
      setStatusBanner("Deleted saved resume record.");
      await loadOverview();
    }
  }

  async function handleAdminExport(
    resumeId: string,
    format: "pdf" | "docx"
  ) {
    const res = await fetch("/api/admin/export-resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeId, format }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/);
    const fileName = match?.[1] || `Admin_Resume.${format}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (loading && !overview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Loading Admin Console...
      </div>
    );
  }

  if (!overview) return null;

  const q = search.trim().toLowerCase();
  const userEmailById = new Map(
    overview.users.map((u) => [u.id, u.email] as const)
  );
  const resumeCountByUser = new Map<string, number>();
  for (const r of overview.resumes) {
    resumeCountByUser.set(r.userId, (resumeCountByUser.get(r.userId) || 0) + 1);
  }

  const filteredOrders = overview.orders.filter(
    (o) =>
      !q ||
      o.email.toLowerCase().includes(q) ||
      o.receiptId.toLowerCase().includes(q) ||
      o.providerOrderId.toLowerCase().includes(q)
  );

  const filteredUsers = overview.users.filter(
    (u) =>
      !q ||
      u.email.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.plan.toLowerCase().includes(q)
  );

  const filteredResumes = overview.resumes.filter((r) => {
    const ownerEmail = userEmailById.get(r.userId) || "";
    return (
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.targetRole.toLowerCase().includes(q) ||
      ownerEmail.toLowerCase().includes(q) ||
      (r.document.contact?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Admin Header */}
      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-extrabold tracking-tight">
                ATSPulse Admin Console
              </h1>
              <p className="text-xs text-slate-400">
                Owner: {overview.admin.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold ${
                overview.storageMode === "postgresql"
                  ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-300"
                  : "border-amber-500/40 bg-amber-950/60 text-amber-200"
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {overview.storageMode === "postgresql"
                ? "PostgreSQL Connected"
                : "Local File Store"}
            </span>

            <Link
              href="/"
              className="rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Public Site
            </Link>

            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              Admin Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {statusBanner && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {statusBanner}
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* KPI Grid */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              INR Revenue
            </span>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              ₹{overview.metrics.totalRevenueInr.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Razorpay / India UPI
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              USD Revenue
            </span>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              ${overview.metrics.totalRevenueUsd.toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-xs text-slate-500">Stripe / Global Cards</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Users
            </span>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {overview.metrics.totalUsers}
            </p>
            <p className="mt-1 text-xs text-emerald-700 font-semibold">
              {overview.metrics.activePaidUsers} active paid passes
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Orders
            </span>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {overview.metrics.paidOrdersCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Paid • {overview.metrics.pendingOrdersCount} pending
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Saved Resumes
            </span>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {overview.metrics.totalSavedResumes}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Inspect &amp; export PDF/DOCX
            </p>
          </div>
        </section>

        {/* Funnel Analytics Bar */}
        {funnel && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Conversion Funnel Totals
              </span>
              <div className="flex flex-wrap gap-2 text-xs">
                {(
                  [
                    ["Landing", funnel.landing_viewed],
                    ["Uploaded", funnel.file_uploaded],
                    ["Score Viewed", funnel.score_viewed],
                    ["Paywall Click", funnel.paywall_clicked],
                    ["Paid", funnel.payment_succeeded],
                    ["PDF Export", funnel.pdf_downloaded],
                  ] as const
                ).map(([label, val]) => (
                  <span
                    key={label}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700"
                  >
                    {label}: <strong className="text-blue-700">{val}</strong>
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                activeTab === "orders"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Payments &amp; Orders ({overview.orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                activeTab === "users"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              All Users ({overview.users.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("resumes")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                activeTab === "resumes"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              All Resumes ({overview.resumes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("guide")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                activeTab === "guide"
                  ? "bg-blue-600 text-white"
                  : "text-blue-700 hover:bg-blue-50"
              }`}
            >
              Payment Setup Guide
            </button>
          </div>

          {activeTab !== "guide" && (
            <div className="relative w-full sm:w-72">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search email, receipt, role..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Orders */}
        {activeTab === "orders" && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Receipt</th>
                    <th className="px-4 py-3 font-bold">User Email</th>
                    <th className="px-4 py-3 font-bold">Plan</th>
                    <th className="px-4 py-3 font-bold">Amount</th>
                    <th className="px-4 py-3 font-bold">Gateway</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No orders found yet.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {ord.receiptId}
                        </td>
                        <td className="px-4 py-3">{ord.email}</td>
                        <td className="px-4 py-3">{ord.tierId}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {ord.currency === "INR"
                            ? `₹${ord.amount}`
                            : `$${ord.amount}`}
                        </td>
                        <td className="px-4 py-3 uppercase font-semibold">
                          {ord.provider}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              ord.status === "paid"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {ord.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {new Date(ord.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 2: Users */}
        {activeTab === "users" && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Email &amp; Name</th>
                    <th className="px-4 py-3 font-bold">Plan</th>
                    <th className="px-4 py-3 font-bold">Pass Expires</th>
                    <th className="px-4 py-3 font-bold">Saved Resumes</th>
                    <th className="px-4 py-3 font-bold">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No users found yet.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{u.email}</p>
                          <p className="text-[11px] text-slate-500">{u.name}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              u.plan === "free"
                                ? "bg-slate-100 text-slate-600"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {u.plan}
                          </span>
                          {u.subscriptionCancelled && (
                            <span className="ml-1.5 text-[10px] font-semibold text-rose-600">
                              (Cancelled)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {u.passExpiresAt
                            ? new Date(u.passExpiresAt).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {resumeCountByUser.get(u.id) || 0}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSetPlan(u.id, "pass-7d")}
                              className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                            >
                              Grant 7-Day
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSetPlan(u.id, "pro-monthly")
                              }
                              className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              Grant Pro
                            </button>
                            {u.plan !== "free" && (
                              <button
                                type="button"
                                onClick={() => handleSetPlan(u.id, "free")}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                              >
                                Revoke
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 3: Resumes */}
        {activeTab === "resumes" && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Resume Title</th>
                    <th className="px-4 py-3 font-bold">User Email</th>
                    <th className="px-4 py-3 font-bold">Target Role</th>
                    <th className="px-4 py-3 font-bold">Score</th>
                    <th className="px-4 py-3 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredResumes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No saved resumes yet.
                      </td>
                    </tr>
                  ) : (
                    filteredResumes.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{r.title}</p>
                          <p className="text-[11px] text-slate-500">
                            Template: {r.document.template} •{" "}
                            {new Date(r.createdAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {userEmailById.get(r.userId) || r.userId}
                        </td>
                        <td className="px-4 py-3">{r.targetRole}</td>
                        <td className="px-4 py-3 font-bold text-blue-700">
                          {r.atsScore}
                          {r.projectedScore ? ` → ${r.projectedScore}` : ""}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInspectedResume(r)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50"
                            >
                              <Eye className="h-3 w-3" />
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminExport(r.id, "pdf")}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 font-bold text-white hover:bg-slate-800"
                            >
                              <Download className="h-3 w-3" />
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminExport(r.id, "docx")}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50"
                            >
                              DOCX
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteResume(r.id)}
                              className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label="Delete resume"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 4: Payment Setup & Operations Guide */}
        {activeTab === "guide" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-extrabold text-slate-900">
                Live Gateway &amp; Infrastructure Status
              </h2>
              <div className="mt-4 space-y-2.5 text-xs">
                {[
                  ["PostgreSQL Database (DATABASE_URL)", overview.gateways.postgresConfigured],
                  ["Razorpay India Keys (RAZORPAY_KEY_ID/SECRET)", overview.gateways.razorpayConfigured],
                  ["Razorpay Webhook Secret", overview.gateways.razorpayWebhookConfigured],
                  ["Stripe Global Key (STRIPE_SECRET_KEY)", overview.gateways.stripeConfigured],
                  ["Stripe Webhook Secret", overview.gateways.stripeWebhookConfigured],
                  ["Resend Email Receipts (RESEND_API_KEY)", overview.gateways.resendConfigured],
                  ["Gemini AI Key (GEMINI_API_KEY)", overview.gateways.geminiConfigured],
                ].map(([label, ok]) => (
                  <div
                    key={String(label)}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-slate-800">{label}</span>
                    {ok ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <XCircle className="h-4 w-4" />
                        Sandbox / Fallback
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs text-xs leading-relaxed text-slate-700 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                Payments &amp; Bank Payouts Kaise Handle Karein
              </h2>
              <p>
                <strong>1. India UPI / Cards (Razorpay):</strong> User ₹149 ya
                ₹299 UPI/GPay/PhonePe/Card se pay karta hai → Razorpay signature
                verify hote hi user ka pass <strong>automatically</strong>{" "}
                unlock ho jata hai. Paisa aapke Razorpay linked Indian bank
                account mein <strong>T+2 business days</strong> mein settle
                hota hai (aapko kuch manual verify nahi karna).
              </p>
              <p>
                <strong>2. Global USD Cards (Stripe):</strong> International
                users $9 ya $19 Stripe Checkout par pay karte hain →{" "}
                <code>/api/webhooks/stripe</code> webhook automatically pass
                unlock karta hai aur Resend se invoice email bhejta hai.
              </p>
              <p>
                <strong>3. Refunds / Customer Issues:</strong> Agar kabhi
                refund ya support case aaye, toh Razorpay/Stripe dashboard se
                refund issue karein aur yahan <strong>All Users</strong> tab
                mein <em>Grant / Revoke</em> button se pass control karein.
              </p>
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 font-mono text-[11px] text-blue-900">
                <p>Razorpay Webhook: /api/webhooks/razorpay</p>
                <p>Stripe Webhook: /api/webhooks/stripe</p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Resume Inspection Modal */}
      {inspectedResume && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {inspectedResume.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {inspectedResume.document.contact.name} •{" "}
                  {inspectedResume.document.contact.email} •{" "}
                  {inspectedResume.document.contact.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedResume(null)}
                aria-label="Close resume preview"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-700">
              <div>
                <h4 className="font-bold uppercase text-slate-500">Summary</h4>
                <p className="mt-1 leading-relaxed">
                  {inspectedResume.document.summary || "—"}
                </p>
              </div>
              <div>
                <h4 className="font-bold uppercase text-slate-500">Skills</h4>
                <p className="mt-1">
                  {inspectedResume.document.skills.join(" • ") || "—"}
                </p>
              </div>
              <div>
                <h4 className="font-bold uppercase text-slate-500">
                  Experience ({inspectedResume.document.experience.length})
                </h4>
                {inspectedResume.document.experience.map((exp) => (
                  <div key={exp.id} className="mt-2">
                    <p className="font-bold text-slate-900">{exp.heading}</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4">
                      {exp.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
