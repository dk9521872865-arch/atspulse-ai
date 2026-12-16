import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { SEO_ROLES } from "@/lib/seo-roles";

interface SeoToolLandingProps {
  badge: string;
  h1: string;
  subtitle: string;
  highlights: string[];
  faqs: Array<{ question: string; answer: string }>;
  canonicalPath: string;
}

export function SeoToolLanding({
  badge,
  h1,
  subtitle,
  highlights,
  faqs,
  canonicalPath,
}: SeoToolLandingProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ATSPulse AI",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: `https://atspulse.ai${canonicalPath}`,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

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

          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/dashboard" className="text-slate-600 hover:text-slate-900">
              Dashboard
            </Link>
            <Link
              href="/#analyzer"
              className="rounded-xl bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Launch Free Tool →
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            {badge}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {h1}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-600">{subtitle}</p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/#analyzer"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
            >
              Start Free 10-Sec Check
              <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              No login required for free scan • India &amp; Global
            </span>
          </div>
        </div>

        {/* Programmatic Role Keywords Directory */}
        <section className="mt-12">
          <h2 className="text-xl font-extrabold text-slate-900">
            Explore ATS Resume Keywords by Role
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SEO_ROLES.map((role) => (
              <Link
                key={role.slug}
                href={`/resume-keywords/${role.slug}`}
                className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-xs"
              >
                <p className="text-sm font-bold text-slate-900">{role.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {role.topKeywords.slice(0, 3).join(", ")}...
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ Block */}
        <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-extrabold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 space-y-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="border-b border-slate-100 pb-4 last:border-none last:pb-0"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  {faq.question}
                </h3>
                <p className="mt-1 text-sm text-slate-600">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
