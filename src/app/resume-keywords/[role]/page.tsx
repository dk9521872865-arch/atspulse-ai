import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { getSeoRoleBySlug, SEO_ROLES } from "@/lib/seo-roles";

export function generateStaticParams() {
  return SEO_ROLES.map((role) => ({ role: role.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role: slug } = await params;
  const role = getSeoRoleBySlug(slug);
  if (!role) {
    return { title: "Role Keywords Not Found — ATSPulse AI" };
  }
  return {
    title: `${role.title} ATS Resume Keywords & Checklist — ATSPulse AI`,
    description: role.description,
  };
}

export default async function RoleKeywordsPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role: slug } = await params;
  const role = getSeoRoleBySlug(slug);
  if (!role) notFound();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-extrabold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span>
              ATSPulse<span className="text-blue-600">.ai</span>
            </span>
          </Link>
          <Link
            href="/#analyzer"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Check Your {role.title} CV →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            Programmatic ATS Keyword Guide
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {role.headline}
          </h1>
          <p className="mt-3 text-base text-slate-600">{role.description}</p>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                High-Impact ATS Keywords
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {role.topKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {kw}
                  </span>
                ))}
              </div>

              <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-600">
                Recommended Action Verbs
              </h3>
              <p className="mt-1.5 text-sm font-semibold text-blue-700">
                {role.actionVerbs.join(" • ")}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Top {role.title} ATS Rejection Traps
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-amber-900">
                {role.rejectionReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-5">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Want to see how your {role.title} resume scores right now?
              </p>
              <p className="text-xs text-slate-600">
                Upload your PDF/DOCX and get an instant keyword gap report free.
              </p>
            </div>
            <Link
              href="/#analyzer"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-xs font-bold text-white hover:bg-blue-700"
            >
              Scan My Resume Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
