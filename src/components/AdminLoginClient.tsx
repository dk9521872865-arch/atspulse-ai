"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Lock, ShieldCheck } from "lucide-react";

export function AdminLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [configStatus, setConfigStatus] = useState<{
    configured: boolean;
    isLocalFallback: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((res) => res.json())
      .then(
        (data: {
          authenticated?: boolean;
          configStatus?: { configured: boolean; isLocalFallback: boolean };
        }) => {
          if (data.authenticated) {
            router.replace("/admin");
            return;
          }
          if (data.configStatus) {
            setConfigStatus(data.configStatus);
          }
        }
      )
      .catch(() => {
        // Ignore session check failure
      });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setErrorMsg(data.error || "Login failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400">
          <ShieldCheck className="h-4 w-4" />
          Owner-Only Access
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
          ATSPulse Admin Login
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Dedicated admin authentication — completely separate from customer
          accounts.
        </p>

        {configStatus && !configStatus.configured && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/60 p-3.5 text-xs text-rose-200">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              Admin Credentials Not Set on Vercel
            </p>
            <p className="mt-1 text-rose-300">
              Add <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> in
              Vercel Project Settings → Environment Variables, then redeploy.
            </p>
          </div>
        )}

        {configStatus?.isLocalFallback && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/50 p-3 text-xs text-amber-200">
            <strong>Local Dev Mode:</strong> Default credentials active (
            <code className="text-amber-100">admin@atspulse.ai</code> /{" "}
            <code className="text-amber-100">Admin@12345</code>). Set{" "}
            <code>ADMIN_EMAIL</code> &amp; <code>ADMIN_PASSWORD</code> in{" "}
            <code>.env.local</code> before production.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-slate-300"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-slate-300"
            >
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? "Verifying..." : "Sign In to Admin Panel"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-800 pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-slate-400 hover:text-white"
          >
            ← Back to Public ATSPulse Site
          </Link>
        </div>
      </div>
    </div>
  );
}
